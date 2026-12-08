const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const User = require('../models/User');
const Intern = require('../models/Intern');
const Task = require('../models/Task');
const { protect, requireRole } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect, requireRole('admin'));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const baseSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().max(254).transform((v) => v.toLowerCase().trim()),
  phone: z.string().trim().min(5).max(30),
  department: z.string().trim().min(2).max(80),
  joiningDate: z.coerce.date(),
  status: z.enum(['Active', 'Inactive']).default('Active')
});

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  const q = (req.query.q || '').toString().trim().slice(0, 80);
  if (q) filter.$or = [
    { name: { $regex: escapeRegex(q), $options: 'i' } }, { email: { $regex: escapeRegex(q), $options: 'i' } },
    { department: { $regex: escapeRegex(q), $options: 'i' } }
  ];
  if (['Active', 'Inactive'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.department) filter.department = req.query.department;
  const interns = await Intern.find(filter).sort({ createdAt: -1 }).lean();
  const counts = await Task.aggregate([{ $match: { intern: { $in: interns.map((i) => i._id) } } }, { $group: { _id: '$intern', assigned: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } } } }]);
  const byId = new Map(counts.map((c) => [c._id.toString(), c]));
  res.json({ success: true, data: interns.map((i) => ({ ...i, taskStats: byId.get(i._id.toString()) || { assigned: 0, completed: 0 } })) });
}));

router.post('/', asyncHandler(async (req, res) => {
  const parsed = baseSchema.extend({ initialPassword: z.string().min(10).max(100) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Check the intern details. Password must be at least 10 characters.', errors: parsed.error.flatten().fieldErrors });
  const input = parsed.data;
  if (await User.exists({ email: input.email }) || await Intern.exists({ email: input.email })) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  const user = await User.create({ name: input.name, email: input.email, passwordHash: await bcrypt.hash(input.initialPassword, 12), role: 'intern' });
  try {
    const intern = await Intern.create({ name: input.name, email: input.email, phone: input.phone, department: input.department, joiningDate: input.joiningDate, status: input.status, user: user._id });
    user.intern = intern._id;
    await user.save();
    res.status(201).json({ success: true, data: { intern: intern.toObject(), provisionedCredentials: { email: input.email, initialPassword: input.initialPassword } }, message: 'Intern created and login provisioned. Copy the initial password now; it is not stored in readable form.' });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const intern = await Intern.findById(req.params.id).lean();
  if (!intern) return res.status(404).json({ success: false, message: 'Intern not found.' });
  const [tasks, user] = await Promise.all([
    Task.find({ intern: intern._id }).sort({ deadline: 1 }).lean(),
    User.findById(intern.user).select('name email role createdAt').lean()
  ]);
  res.json({ success: true, data: { ...intern, user, tasks } });
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const parsed = baseSchema.partial().extend({ initialPassword: z.string().min(10).max(100).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Some intern fields are invalid.', errors: parsed.error.flatten().fieldErrors });
  const intern = await Intern.findById(req.params.id);
  if (!intern) return res.status(404).json({ success: false, message: 'Intern not found.' });
  const input = parsed.data;
  if (input.email && input.email !== intern.email) {
    const duplicate = await User.exists({ email: input.email, _id: { $ne: intern.user } });
    if (duplicate) return res.status(409).json({ success: false, message: 'That email is already in use.' });
  }
  const { initialPassword, ...changes } = input;
  Object.assign(intern, changes);
  await intern.save();
  const userChanges = {};
  if (changes.name) userChanges.name = changes.name;
  if (changes.email) userChanges.email = changes.email;
  if (initialPassword) userChanges.passwordHash = await bcrypt.hash(initialPassword, 12);
  if (Object.keys(userChanges).length) await User.findByIdAndUpdate(intern.user, userChanges);
  res.json({ success: true, data: intern, message: initialPassword ? 'Intern updated and password reset.' : 'Intern updated.' });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const intern = await Intern.findById(req.params.id);
  if (!intern) return res.status(404).json({ success: false, message: 'Intern not found.' });
  await Promise.all([User.findByIdAndDelete(intern.user), Task.deleteMany({ intern: intern._id }), intern.deleteOne()]);
  res.json({ success: true, message: 'Intern, login account and assigned tasks deleted.' });
}));

module.exports = router;
