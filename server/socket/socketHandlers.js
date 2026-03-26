const Chat = require('../models/Chat');
const { processCustomerMessage, processAgentMessage } = require('../services/chatService');
const { validateSendMessage, validateChatRoom, validateTyping } = require('../utils/validators');
const logger = require('../utils/logger');

/**
 * Register all socket event handlers for a connected socket.
 * Events use camelCase naming convention: chat:sendMessage, agent:goOnline, etc.
 *
 * AUDIT COMPLIANCE:
 * ✅ All async handlers wrapped in try-catch
 * ✅ All incoming payloads validated before processing
 * ✅ Idempotency via clientMessageId (duplicates return ack without re-broadcast)
 * ✅ ObjectId validation on all chatId params
 *
 * @param {Object} io - Socket.io server instance
 * @param {Object} socket - Connected socket instance (with socket.user attached)
 */
const registerHandlers = (io, socket) => {
  const user = socket.user;

  // ---------- AUTO-JOIN user's personal room ----------
  socket.join(`user:${user._id}`);

  // Auto-join agents room
  if (user.role === 'agent') {
    socket.join('agents');
  }

  // ====================================================
  //  CHAT EVENTS
  // ====================================================

  /**
   * chat:join — Join a specific chat room
   */
  socket.on('chat:join', async (payload) => {
    try {
      // Validate payload
      const validation = validateChatRoom(payload);
      if (!validation.valid) {
        return socket.emit('error', { event: 'chat:join', message: validation.error });
      }

      const { chatId } = payload;
      const chat = await Chat.findById(chatId);
      if (!chat) return socket.emit('error', { event: 'chat:join', message: 'Chat not found' });

      // Authorization check
      if (user.role === 'customer' && chat.customer.toString() !== user._id.toString()) {
        return socket.emit('error', { event: 'chat:join', message: 'Not authorized to join this chat' });
      }

      socket.join(`chat:${chatId}`);
      logger.debug(`${user.name} joined chat:${chatId}`);
    } catch (error) {
      logger.error('chat:join error:', error.message);
      socket.emit('error', { event: 'chat:join', message: 'Failed to join chat' });
    }
  });

  /**
   * chat:leave — Leave a specific chat room
   */
  socket.on('chat:leave', (payload) => {
    try {
      const validation = validateChatRoom(payload);
      if (!validation.valid) {
        return socket.emit('error', { event: 'chat:leave', message: validation.error });
      }

      socket.leave(`chat:${payload.chatId}`);
      logger.debug(`${user.name} left chat:${payload.chatId}`);
    } catch (error) {
      logger.error('chat:leave error:', error.message);
      socket.emit('error', { event: 'chat:leave', message: 'Failed to leave chat' });
    }
  });

  /**
   * chat:sendMessage — Send a message in a chat.
   * Handles both customer messages (may trigger AI) and agent messages.
   *
   * Payload: { chatId: string, content: string, clientMessageId?: string }
   *   - clientMessageId is optional; if provided, enables idempotency.
   *     Duplicate sends with the same clientMessageId return an ack
   *     without re-broadcasting the message.
   */
  socket.on('chat:sendMessage', async (payload) => {
    try {
      // ---- VALIDATE PAYLOAD ----
      const validation = validateSendMessage(payload);
      if (!validation.valid) {
        return socket.emit('error', { event: 'chat:sendMessage', message: validation.error });
      }

      const { chatId, content, clientMessageId = null } = payload;

      const chat = await Chat.findById(chatId);
      if (!chat) {
        return socket.emit('error', { event: 'chat:sendMessage', message: 'Chat not found' });
      }

      // Ensure chat isn't resolved
      if (chat.status === 'resolved') {
        return socket.emit('error', { event: 'chat:sendMessage', message: 'Cannot send message to a resolved chat' });
      }

      // ---- CUSTOMER sending a message ----
      if (user.role === 'customer') {
        // Ensure customer owns this chat
        if (chat.customer.toString() !== user._id.toString()) {
          return socket.emit('error', { event: 'chat:sendMessage', message: 'Not authorized' });
        }

        const result = await processCustomerMessage(chatId, user._id, content.trim(), clientMessageId);

        // Acknowledge to sender (always, even for duplicates)
        socket.emit('chat:messageAck', {
          messageId: result.customerMessage._id,
          chatId,
          timestamp: result.customerMessage.timestamp,
          isDuplicate: result.isDuplicate || false,
        });

        // If this was a duplicate, don't re-broadcast
        if (result.isDuplicate) {
          logger.debug(`Skipping broadcast for duplicate message: ${clientMessageId}`);
          return;
        }

        // Broadcast customer message to chat room (excluding sender)
        socket.to(`chat:${chatId}`).emit('chat:newMessage', {
          message: {
            _id: result.customerMessage._id,
            chat: chatId,
            senderType: 'customer',
            senderUser: { _id: user._id, name: user.name, role: user.role },
            content: result.customerMessage.content,
            timestamp: result.customerMessage.timestamp,
          },
        });

        // If AI responded, send AI message to the entire chat room
        if (result.aiMessage) {
          // Small delay to simulate AI "thinking"
          setTimeout(() => {
            try {
              io.to(`chat:${chatId}`).emit('chat:newMessage', {
                message: {
                  _id: result.aiMessage._id,
                  chat: chatId,
                  senderType: result.aiMessage.senderType,
                  senderUser: null,
                  content: result.aiMessage.content,
                  timestamp: result.aiMessage.timestamp,
                },
              });

              // If handoff was triggered, notify customer and agents
              if (result.handoffTriggered) {
                io.to(`chat:${chatId}`).emit('chat:handoffStarted', {
                  chatId,
                  reason: result.handoffReason,
                });

                // Notify all online agents about new waiting chat
                io.to('agents').emit('agent:newChatWaiting', {
                  chat: {
                    _id: chatId,
                    customer: { _id: user._id, name: user.name },
                    status: 'waitingForAgent',
                    handoffReason: result.handoffReason,
                    createdAt: chat.createdAt,
                  },
                });
              }
            } catch (timeoutError) {
              logger.error('Error in AI message broadcast:', timeoutError.message);
            }
          }, 500);
        }
      }

      // ---- AGENT sending a message ----
      else if (user.role === 'agent') {
        if (chat.status !== 'withAgent') {
          return socket.emit('error', {
            event: 'chat:sendMessage',
            message: 'Cannot send message — chat is not assigned to an agent',
          });
        }

        // Verify this agent is assigned to the chat
        if (!chat.assignedAgent || chat.assignedAgent.toString() !== user._id.toString()) {
          return socket.emit('error', {
            event: 'chat:sendMessage',
            message: 'You are not assigned to this chat',
          });
        }

        const result = await processAgentMessage(chatId, user._id, content.trim(), clientMessageId);

        // Acknowledge to agent (always, even for duplicates)
        socket.emit('chat:messageAck', {
          messageId: result.message._id,
          chatId,
          timestamp: result.message.timestamp,
          isDuplicate: result.isDuplicate || false,
        });

        // Skip broadcast for duplicates
        if (result.isDuplicate) {
          logger.debug(`Skipping broadcast for duplicate agent message: ${clientMessageId}`);
          return;
        }

        // Broadcast to chat room (excluding sender)
        socket.to(`chat:${chatId}`).emit('chat:newMessage', {
          message: {
            _id: result.message._id,
            chat: chatId,
            senderType: 'agent',
            senderUser: { _id: user._id, name: user.name, role: user.role },
            content: result.message.content,
            timestamp: result.message.timestamp,
          },
        });
      }
    } catch (error) {
      logger.error('chat:sendMessage error:', error.message);
      socket.emit('error', { event: 'chat:sendMessage', message: 'Failed to send message' });
    }
  });

  /**
   * chat:typing — Typing indicator
   */
  socket.on('chat:typing', (payload) => {
    try {
      // Validate payload
      const validation = validateTyping(payload);
      if (!validation.valid) {
        return socket.emit('error', { event: 'chat:typing', message: validation.error });
      }

      socket.to(`chat:${payload.chatId}`).emit('chat:typingUpdate', {
        chatId: payload.chatId,
        userId: user._id,
        name: user.name,
        isTyping: payload.isTyping,
      });
    } catch (error) {
      logger.error('chat:typing error:', error.message);
    }
  });

  // ====================================================
  //  AGENT EVENTS
  // ====================================================

  /**
   * agent:goOnline — Agent becomes available
   */
  socket.on('agent:goOnline', async () => {
    try {
      if (user.role !== 'agent') {
        return socket.emit('error', { event: 'agent:goOnline', message: 'Only agents can go online' });
      }

      user.isOnline = true;
      await user.save();
      socket.join('agents');
      logger.info(`Agent ${user.name} is now online`);

      // Send current queue to the agent
      const queue = await Chat.find({ status: 'waitingForAgent' })
        .populate('customer', 'name email')
        .sort({ createdAt: 1 })
        .lean();

      socket.emit('agent:queueUpdate', { queue });
    } catch (error) {
      logger.error('agent:goOnline error:', error.message);
      socket.emit('error', { event: 'agent:goOnline', message: 'Failed to go online' });
    }
  });

  /**
   * agent:goOffline — Agent becomes unavailable
   */
  socket.on('agent:goOffline', async () => {
    try {
      if (user.role !== 'agent') {
        return socket.emit('error', { event: 'agent:goOffline', message: 'Only agents can go offline' });
      }

      user.isOnline = false;
      await user.save();
      socket.leave('agents');
      logger.info(`Agent ${user.name} is now offline`);
    } catch (error) {
      logger.error('agent:goOffline error:', error.message);
      socket.emit('error', { event: 'agent:goOffline', message: 'Failed to go offline' });
    }
  });

  // ====================================================
  //  DISCONNECT
  // ====================================================

  socket.on('disconnect', async () => {
    try {
      logger.info(`Socket disconnected: ${user.name} (${user.role})`);

      // Set agent offline on disconnect
      if (user.role === 'agent') {
        user.isOnline = false;
        await user.save();
      }
    } catch (error) {
      logger.error('disconnect handler error:', error.message);
      // Can't emit to a disconnected socket, just log
    }
  });
};

module.exports = { registerHandlers };
