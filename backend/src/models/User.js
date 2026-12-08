const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'intern'], required: true, index: true },
  intern: { type: mongoose.Schema.Types.ObjectId, ref: 'Intern', default: null }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('User', userSchema);
