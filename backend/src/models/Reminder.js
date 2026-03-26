const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact', required: true, index: true },
    remindAt: { type: Date, required: true, index: true },

    // node-cron will mark reminders as `due` once remindAt has passed.
    status: { type: String, required: true, enum: ['scheduled', 'due', 'completed'], default: 'scheduled' },
  },
  { timestamps: true }
);

reminderSchema.index({ userId: 1, contactId: 1, remindAt: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);

