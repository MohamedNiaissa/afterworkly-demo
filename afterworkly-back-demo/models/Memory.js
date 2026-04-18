const mongoose = require('mongoose');

const memorySchema = mongoose.Schema(
  {
    text: { type: String, required: false },
    image: { type: String, required: false },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { versionKey: false }
);

// Add index for faster queries
memorySchema.index({ issuedBy: 1 });
memorySchema.index({ eventId: 1 });

module.exports = mongoose.model('Memory', memorySchema); 