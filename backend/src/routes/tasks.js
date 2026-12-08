const express = require('express');
const { z } = require('zod');
const Intern = require('../models/Intern');
const Task = require('../models/Task');
const { protect, requireRole } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const taskSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(4000),
  internId: z.string().min(1),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
  status: z.enum(['Pending', 'In Progress', 'Completed']).default('Pending'),
  deadline: z.coerce.date()
});
const populateTask = (query) => query.populate('intern', 'name email department status').populate('assignedBy', 'name email');

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'intern') {
    if (!req.user.internId) return res.json({ success: true, data: [] });
    filter.intern = req.user.internId;
  }
  if (['Pending', 'In Progress', 'Completed'].includes(req.query.status)) filter.status = req.query.status;
  if (['Low', 'Medium', 'High', 'Urgent'].includes(req.query.priority)) filter.priority = req.query.priority;
  if (req.query.internId && req.user.role === 'admin') filter.intern = req.query.internId;
  const q = (req.query.q || '').toString().trim().slice(0, 100);
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };
  const tasks = await populateTask(Task.find(filter)).sort({ deadline: 1, createdAt: -1 }).lean();
  res.json({ success: true, data: tasks });
}));

router.post('/', requireRole('admin'), asyncHandler(async (req, res) => {
  const parsed = taskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Check the task details.', errors: parsed.error.flatten().fieldErrors });
  const input = parsed.data;
  const intern = await Intern.findById(input.internId);
  if (!intern) return res.status(404).json({ success: false, message: 'Assigned intern was not found.' });
  if (intern.status !== 'Active') return res.status(400).json({ success: false, message: 'Tasks can only be assigned to active interns.' });
  const task = await Task.create({ title: input.title, description: input.description, intern: intern._id, assignedBy: req.user.id, priority: input.priority, status: input.status, deadline: input.deadline, completedAt: input.status === 'Completed' ? new Date() : null });
  res.status(201).json({ success: true, data: await populateTask(Task.findById(task._id)).lean(), message: 'Task assigned successfully.' });
}));

router.patch('/:id', requireRole('admin'), asyncHandler(async (req, res) => {
  const allowed = z.object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(5).max(4000).optional(),
    internId: z.string().min(1).optional(),
    priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
    status: z.enum(['Pending', 'In Progress', 'Completed']).optional(),
    deadline: z.coerce.date().optional()
  }).safeParse(req.body);
  if (!allowed.success) return res.status(400).json({ success: false, message: 'Some task fields are invalid.', errors: allowed.error.flatten().fieldErrors });
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
  const changes = { ...allowed.data };
  if (changes.internId) {
    const intern = await Intern.findById(changes.internId);
    if (!intern || (intern.status !== 'Active' && intern._id.toString() !== task.intern.toString())) return res.status(400).json({ success: false, message: 'Choose an active intern.' });
    task.intern = intern._id;
    delete changes.internId;
  }
  Object.assign(task, changes);
  if (changes.status === 'Completed') task.completedAt = task.completedAt || new Date();
  if (changes.status && changes.status !== 'Completed') task.completedAt = null;
  await task.save();
  res.json({ success: true, data: await populateTask(Task.findById(task._id)).lean(), message: 'Task updated.' });
}));

router.delete('/:id', requireRole('admin'), asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
  res.json({ success: true, message: 'Task deleted.' });
}));

router.post('/:id/submission', requireRole('intern'), asyncHandler(async (req, res) => {
  const safeWebUrl = z.string().trim().max(2048).url().refine((value) => /^https?:\/\//i.test(value), { message: 'Use a link beginning with http:// or https://.' });
  const schema = z.object({ description: z.string().trim().max(3000).default(''), url: safeWebUrl.or(z.literal('')).default('') }).refine((v) => v.description.length >= 10 || v.url.length > 0, { message: 'Add a description or a valid link.' });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Add a short description and/or a valid GitHub or document URL.' });
  const task = await Task.findOne({ _id: req.params.id, intern: req.user.internId });
  if (!task) return res.status(404).json({ success: false, message: 'Task not found in your assignments.' });
  if (task.status === 'Completed') return res.status(400).json({ success: false, message: 'This task is already completed.' });
  if (task.submission?.submittedAt) {
    task.submissionHistory = task.submissionHistory || [];
    task.submissionHistory.push(task.submission.toObject ? task.submission.toObject() : { ...task.submission });
  }
  task.submission.description = parsed.data.description;
  task.submission.url = parsed.data.url;
  task.submission.submittedAt = new Date();
  task.submission.status = 'Pending Review';
  task.submission.reviewNote = '';
  if (task.status === 'Pending') task.status = 'In Progress';
  await task.save();
  res.json({ success: true, data: await populateTask(Task.findById(task._id)).lean(), message: 'Submission sent to your administrator for review.' });
}));

router.patch('/:id/review', requireRole('admin'), asyncHandler(async (req, res) => {
  const schema = z.object({ decision: z.enum(['Approved', 'Revision Requested']), reviewNote: z.string().trim().max(2000).default('') });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Choose a valid review decision.' });
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
  if (!task.submission || !task.submission.submittedAt) return res.status(400).json({ success: false, message: 'This task has no submission to review.' });
  task.submission.status = parsed.data.decision;
  task.submission.reviewNote = parsed.data.reviewNote;
  task.submission.reviewedAt = new Date();
  task.status = parsed.data.decision === 'Approved' ? 'Completed' : 'In Progress';
  task.completedAt = parsed.data.decision === 'Approved' ? new Date() : null;
  await task.save();
  res.json({ success: true, data: await populateTask(Task.findById(task._id)).lean(), message: parsed.data.decision === 'Approved' ? 'Submission approved; task marked complete.' : 'Revision requested and sent back to the intern.' });
}));

module.exports = router;
