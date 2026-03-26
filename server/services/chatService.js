const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { getAiResponse } = require('./aiService');
const { checkForHandoff } = require('./handoffService');
const logger = require('../utils/logger');

/**
 * Process a customer message:
 * 1. Idempotency check (skip if clientMessageId already exists)
 * 2. Save the customer message
 * 3. Check for handoff triggers
 * 4. If withAi → get AI response
 * 5. If handoff needed → transition status
 *
 * @param {string} chatId - Chat ID
 * @param {string} userId - Customer user ID
 * @param {string} content - Message content
 * @param {string|null} clientMessageId - Client-generated unique ID for idempotency
 * @returns {Object} { customerMessage, aiMessage?, handoffTriggered, handoffReason?, isDuplicate? }
 */
const processCustomerMessage = async (chatId, userId, content, clientMessageId = null) => {
  // ---- IDEMPOTENCY CHECK ----
  if (clientMessageId) {
    const existing = await Message.findOne({ clientMessageId }).lean();
    if (existing) {
      logger.warn(`Duplicate message detected: ${clientMessageId}`);
      return {
        customerMessage: existing,
        handoffTriggered: false,
        isDuplicate: true,
      };
    }
  }

  // Save customer message
  const customerMessage = await Message.create({
    chat: chatId,
    senderType: 'customer',
    senderUser: userId,
    content,
    clientMessageId,
  });

  const chat = await Chat.findById(chatId);
  if (!chat) throw new Error('Chat not found');

  // If chat is already with an agent or resolved, just return the saved message
  if (chat.status === 'withAgent' || chat.status === 'resolved') {
    return { customerMessage, handoffTriggered: false, isDuplicate: false };
  }

  // ---------- AI MODE (chat.status === 'withAi') ----------

  // Step 1: Pre-check for handoff keywords (before calling Claude)
  const preCheck = checkForHandoff(content);
  if (preCheck.shouldHandoff) {
    // Trigger handoff without calling AI
    chat.status = 'waitingForAgent';
    chat.handoffReason = preCheck.reason;
    await chat.save();

    const systemMessage = await Message.create({
      chat: chatId,
      senderType: 'system',
      senderUser: null,
      content: 'Transferring you to a human agent. Please wait...',
    });

    return {
      customerMessage,
      aiMessage: systemMessage,
      handoffTriggered: true,
      handoffReason: preCheck.reason,
      isDuplicate: false,
    };
  }

  // Step 2: Get conversation history for AI context
  const history = await Message.find({ chat: chatId })
    .sort({ timestamp: 1 })
    .limit(20) // Last 20 messages for context
    .lean();

  // Filter only customer and AI messages (not system)
  const conversationHistory = history.filter(
    (m) => m.senderType === 'customer' || m.senderType === 'ai'
  );

  // Step 3: Get AI response
  const aiResult = await getAiResponse(conversationHistory);

  // Step 4: Handle handoff from AI
  if (aiResult.handoffRequired) {
    chat.status = 'waitingForAgent';
    chat.handoffReason = aiResult.handoffReason;
    await chat.save();

    // Save AI's transition message
    const aiMessage = await Message.create({
      chat: chatId,
      senderType: 'ai',
      senderUser: null,
      content: aiResult.content,
    });

    return {
      customerMessage,
      aiMessage,
      handoffTriggered: true,
      handoffReason: aiResult.handoffReason,
      isDuplicate: false,
    };
  }

  // Step 5: Normal AI response
  const aiMessage = await Message.create({
    chat: chatId,
    senderType: 'ai',
    senderUser: null,
    content: aiResult.content,
  });

  return { customerMessage, aiMessage, handoffTriggered: false, isDuplicate: false };
};

/**
 * Process an agent message (just save — relay is handled by socket).
 * Supports idempotency via clientMessageId.
 *
 * @param {string} chatId - Chat ID
 * @param {string} agentUserId - Agent user ID
 * @param {string} content - Message content
 * @param {string|null} clientMessageId - Client-generated unique ID for idempotency
 * @returns {Object} { message, isDuplicate }
 */
const processAgentMessage = async (chatId, agentUserId, content, clientMessageId = null) => {
  // Idempotency check
  if (clientMessageId) {
    const existing = await Message.findOne({ clientMessageId }).lean();
    if (existing) {
      logger.warn(`Duplicate agent message detected: ${clientMessageId}`);
      return { message: existing, isDuplicate: true };
    }
  }

  const message = await Message.create({
    chat: chatId,
    senderType: 'agent',
    senderUser: agentUserId,
    content,
    clientMessageId,
  });

  return { message, isDuplicate: false };
};

module.exports = { processCustomerMessage, processAgentMessage };
