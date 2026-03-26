const mongoose = require('mongoose');

const sharedWithSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    permission: { type: String, required: true, enum: ['read', 'write'], default: 'read' },
  },
  { _id: false }
);

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1 },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    phone: { type: String, trim: true, default: '' },
    tags: { type: [String], default: [] },
    notes: { type: String, default: '' },
    lastContacted: { type: Date, default: null },
    priorityScore: { type: Number, default: 0, index: true },

    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sharedWith: { type: [sharedWithSchema], default: [] },
  },
  { timestamps: true }
);

// Useful compound index for sorting & filtering.
contactSchema.index({ owner: 1, priorityScore: -1 });

module.exports = mongoose.model('Contact', contactSchema);

