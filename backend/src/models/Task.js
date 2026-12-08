const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  description: { type: String, trim: true, maxlength: 3000, default: '' },
  url: { type: String, trim: true, maxlength: 2048, default: '' },
  submittedAt: { type: Date, default: null },
  status: { type: String, enum: ['Not Submitted', 'Pending Review', 'Approved', 'Revision Requested'], default: 'Not Submitted' },
  reviewNote: { type: String, trim: true, maxlength: 2000, default: '' },
  reviewedAt: { type: Date, default: null }
}, { _id: false });

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  intern: { type: mongoose.Schema.Types.ObjectId, ref: 'Intern', required: true, index: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium', index: true },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending', index: true },
  deadline: { type: Date, required: true, index: true },
  completedAt: { type: Date, default: null },
  submission: { type: submissionSchema, default: () => ({}) },
  // Preserve reviewed attempts when an intern resubmits after feedback.
  submissionHistory: { type: [submissionSchema], default: [] }
}, { timestamps: true, versionKey: false });

taskSchema.index({ status: 1, deadline: 1 });
taskSchema.index({ intern: 1, status: 1, deadline: 1 });

module.exports = mongoose.model('Task', taskSchema);
