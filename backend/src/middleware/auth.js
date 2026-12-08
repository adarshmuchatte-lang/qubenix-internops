const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Intern = require('../models/Intern');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
  }
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Your session is invalid or has expired. Please sign in again.' });
  }
  const user = await User.findById(payload.sub).select('name email role intern');
  if (!user) return res.status(401).json({ success: false, message: 'Account not found. Please sign in again.' });
  let internId = null;
  if (user.role === 'intern') {
    const intern = user.intern ? await Intern.findById(user.intern).select('status') : null;
    if (!intern || intern.status !== 'Active') return res.status(403).json({ success: false, message: 'This intern account is inactive. Contact your workspace administrator.' });
    internId = intern._id.toString();
  }
  req.user = {
    id: user._id.toString(), name: user.name, email: user.email,
    role: user.role, internId
  };
  next();
});

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

module.exports = { protect, requireRole };
