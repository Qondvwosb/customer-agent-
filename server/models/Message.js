const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  chat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: [true, 'Chat reference is required'],
    index: true,
  },
  senderType: {
    type: String,
    enum: ['customer', 'ai', 'agent', 'system'],
    required: [true, 'Sender type is required'],
  },
  senderUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null, // null for AI and system messages
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [5000, 'Message cannot exceed 5000 characters'],
  },
  /**
   * Client-generated unique ID for idempotency.
   * Prevents duplicate message saves when a client retries a send.
   * Format: "<chatId>:<userId>:<timestamp>:<random>" or UUID.
   */
  clientMessageId: {
    type: String,
    default: null,
    sparse: true, // Allow nulls but enforce uniqueness on non-null values
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Unique sparse index for idempotency — prevents duplicate messages
messageSchema.index({ clientMessageId: 1 }, { unique: true, sparse: true });

// Compound index for fetching chat messages in order
messageSchema.index({ chat: 1, timestamp: 1 });

// Index for querying by senderType within a chat (analytics/filtering)
messageSchema.index({ chat: 1, senderType: 1 });

module.exports = mongoose.model('Message', messageSchema);
