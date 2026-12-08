const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const Intern = require('../models/Intern');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many sign-in attempts. Please try again in 15 minutes.' } });
const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) });

router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Enter a valid email and password.' });
  const email = parsed.data.email.toLowerCase().trim();
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
  }
  if (user.role === 'intern') {
    const intern = user.intern ? await Intern.findById(user.intern).select('status') : null;
    if (!intern || intern.status !== 'Active') return res.status(403).json({ success: false, message: 'This intern account is inactive. Contact your workspace administrator.' });
  }
  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
  res.json({ success: true, data: { token, user: { id: user._id, name: user.name, email: user.email, role: user.role, internId: user.intern ? user.intern.toString() : null } } });
}));

router.get('/me', protect, asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
}));

module.exports = router;
