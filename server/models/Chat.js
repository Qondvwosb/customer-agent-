const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer reference is required'],
      index: true,
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['withAi', 'waitingForAgent', 'withAgent', 'resolved'],
      default: 'withAi',
      index: true,
    },
    handoffReason: {
      type: String,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for common query patterns
chatSchema.index({ customer: 1, status: 1 });          // Customer's chats filtered by status
chatSchema.index({ status: 1, createdAt: -1 });         // Agent dashboard: queue sorted by time
chatSchema.index({ assignedAgent: 1, status: 1 });      // Agent's assigned chats
chatSchema.index({ status: 1, resolvedAt: -1 });        // Resolved chats for stats

module.exports = mongoose.model('Chat', chatSchema);
