const express = require('express');
const { protect, requireRole } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const Intern = require('../models/Intern');
const Task = require('../models/Task');

const router = express.Router();
router.use(protect, requireRole('admin'));

router.get('/', asyncHandler(async (_req, res) => {
  const now = new Date();
  const [totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, overdueTasks, recentTasks, recentInterns, statusBreakdown, departmentBreakdown, reviewQueue] = await Promise.all([
    Intern.countDocuments(),
    Intern.countDocuments({ status: 'Active' }),
    Task.countDocuments(),
    Task.countDocuments({ status: 'Completed' }),
    Task.countDocuments({ status: 'Pending' }),
    Task.countDocuments({ status: 'In Progress' }),
    Task.countDocuments({ status: { $ne: 'Completed' }, deadline: { $lt: now } }),
    Task.find().sort({ updatedAt: -1 }).limit(6).populate('intern', 'name department').lean(),
    Intern.find().sort({ createdAt: -1 }).limit(5).select('name department status createdAt').lean(),
    Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Intern.aggregate([{ $match: { status: 'Active' } }, { $group: { _id: '$department', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }]),
    Task.find({ 'submission.status': 'Pending Review' }).sort({ 'submission.submittedAt': 1 }).limit(5).populate('intern', 'name department').lean()
  ]);
  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index)); date.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setDate(end.getDate() + 1);
    return { date: date.toISOString().slice(0, 10), label: date.toLocaleDateString('en', { weekday: 'short' }), created: 0, completed: 0, _start: date, _end: end };
  });
  const trendStart = lastSevenDays[0]._start;
  const [createdTrend, completedTrend] = await Promise.all([
    Task.aggregate([{ $match: { createdAt: { $gte: trendStart } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { completedAt: { $gte: trendStart, $ne: null } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, count: { $sum: 1 } } }])
  ]);
  const createdMap = new Map(createdTrend.map((d) => [d._id, d.count]));
  const completedMap = new Map(completedTrend.map((d) => [d._id, d.count]));
  const activity = lastSevenDays.map((d) => ({ date: d.date, label: d.label, created: createdMap.get(d.date) || 0, completed: completedMap.get(d.date) || 0 }));
  res.json({ success: true, data: {
    stats: { totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, overdueTasks },
    statusBreakdown: statusBreakdown.map((v) => ({ status: v._id, count: v.count })),
    departmentBreakdown: departmentBreakdown.map((v) => ({ department: v._id, count: v.count })),
    activity, recentTasks, recentInterns, reviewQueue
  } });
}));

module.exports = router;
