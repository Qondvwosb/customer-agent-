/**
 * Validation helpers used across controllers and socket handlers.
 */

const mongoose = require('mongoose');

const isValidObjectId = (id) =>
  typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

const validateRegisterInput = ({ name, email, password, role }) => {
  const errors = [];

  if (!name || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters');
  }
  if (!email || !isValidEmail(email)) {
    errors.push('Valid email is required');
  }
  if (!password || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }
  if (!role || !['customer', 'agent'].includes(role)) {
    errors.push('Role must be "customer" or "agent"');
  }

  return errors;
};

const validateLoginInput = ({ email, password }) => {
  const errors = [];

  if (!email || !isValidEmail(email)) {
    errors.push('Valid email is required');
  }
  if (!password) {
    errors.push('Password is required');
  }

  return errors;
};

// ======================================================
//  SOCKET PAYLOAD VALIDATORS
// ======================================================

/**
 * Validate chat:sendMessage payload.
 * @param {Object} payload - { chatId, content, clientMessageId? }
 * @returns {{ valid: boolean, error?: string }}
 */
const validateSendMessage = (payload) => {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Payload must be an object' };
  }

  const { chatId, content, clientMessageId } = payload;

  if (!chatId || !isValidObjectId(chatId)) {
    return { valid: false, error: 'Valid chatId (ObjectId) is required' };
  }

  if (!content || typeof content !== 'string' || !content.trim()) {
    return { valid: false, error: 'content must be a non-empty string' };
  }

  if (content.length > 5000) {
    return { valid: false, error: 'content cannot exceed 5000 characters' };
  }

  if (clientMessageId !== undefined && clientMessageId !== null) {
    if (typeof clientMessageId !== 'string' || clientMessageId.length > 100) {
      return { valid: false, error: 'clientMessageId must be a string (max 100 chars)' };
    }
  }

  return { valid: true };
};

/**
 * Validate chat:join / chat:leave payload.
 * @param {Object} payload - { chatId }
 * @returns {{ valid: boolean, error?: string }}
 */
const validateChatRoom = (payload) => {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Payload must be an object' };
  }

  if (!payload.chatId || !isValidObjectId(payload.chatId)) {
    return { valid: false, error: 'Valid chatId (ObjectId) is required' };
  }

  return { valid: true };
};

/**
 * Validate chat:typing payload.
 * @param {Object} payload - { chatId, isTyping }
 * @returns {{ valid: boolean, error?: string }}
 */
const validateTyping = (payload) => {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Payload must be an object' };
  }

  if (!payload.chatId || !isValidObjectId(payload.chatId)) {
    return { valid: false, error: 'Valid chatId (ObjectId) is required' };
  }

  if (typeof payload.isTyping !== 'boolean') {
    return { valid: false, error: 'isTyping must be a boolean' };
  }

  return { valid: true };
};

module.exports = {
  isValidObjectId,
  isValidEmail,
  validateRegisterInput,
  validateLoginInput,
  validateSendMessage,
  validateChatRoom,
  validateTyping,
};
