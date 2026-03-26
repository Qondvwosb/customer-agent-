const Message = require('../models/Message');
const Chat = require('../models/Chat');
const { isValidObjectId } = require('../utils/validators');

/**
 * GET /api/chats/:chatId/messages
 * Get message history for a chat (read-only).
 * Messages are sent via Socket.io only — this is for loading history.
 */
const getMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    if (!isValidObjectId(chatId)) {
      return res.status(400).json({ success: false, message: 'Invalid chat ID' });
    }

    // Verify chat exists and user has access
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    if (
      req.user.role === 'customer' &&
      chat.customer.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({ chat: chatId })
      .populate('senderUser', 'name role')
      .sort({ timestamp: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Message.countDocuments({ chat: chatId });

    res.json({
      success: true,
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMessages };
