const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { isValidObjectId } = require('../utils/validators');

/**
 * POST /api/chats
 * Create a new chat session (customer only).
 */
const createChat = async (req, res, next) => {
  try {
    const chat = await Chat.create({
      customer: req.user._id,
      status: 'withAi',
    });

    // Populate customer info
    await chat.populate('customer', 'name email');

    // Create system welcome message
    await Message.create({
      chat: chat._id,
      senderType: 'system',
      senderUser: null,
      content: 'Chat started. You are connected to our AI assistant.',
    });

    res.status(201).json({
      success: true,
      chat,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chats
 * List chats based on user role:
 *  - customer → only their own chats
 *  - agent → all non-resolved chats + their assigned chats
 */
const getChats = async (req, res, next) => {
  try {
    let query;

    if (req.user.role === 'customer') {
      query = Chat.find({ customer: req.user._id });
    } else {
      // Agents see waiting + their assigned + recent resolved
      query = Chat.find({
        $or: [
          { status: { $in: ['waitingForAgent', 'withAgent', 'withAi'] } },
          { assignedAgent: req.user._id },
        ],
      });
    }

    const chats = await query
      .populate('customer', 'name email')
      .populate('assignedAgent', 'name email')
      .sort({ updatedAt: -1 });

    res.json({ success: true, chats });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chats/queue
 * Get chats waiting for an agent.
 */
const getChatQueue = async (req, res, next) => {
  try {
    const queue = await Chat.find({ status: 'waitingForAgent' })
      .populate('customer', 'name email')
      .sort({ createdAt: 1 }); // Oldest first (FIFO)

    res.json({ success: true, queue });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chats/:chatId
 * Get a single chat with metadata.
 */
const getChatById = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    if (!isValidObjectId(chatId)) {
      return res.status(400).json({ success: false, message: 'Invalid chat ID' });
    }

    const chat = await Chat.findById(chatId)
      .populate('customer', 'name email')
      .populate('assignedAgent', 'name email');

    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    // Ensure customer can only view their own chats
    if (
      req.user.role === 'customer' &&
      chat.customer._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this chat' });
    }

    res.json({ success: true, chat });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/chats/:chatId/accept
 * Agent accepts a waiting chat.
 */
const acceptChat = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    if (!isValidObjectId(chatId)) {
      return res.status(400).json({ success: false, message: 'Invalid chat ID' });
    }

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    if (chat.status !== 'waitingForAgent') {
      return res.status(400).json({
        success: false,
        message: `Cannot accept chat in "${chat.status}" status`,
      });
    }

    // Assign agent and update status
    chat.status = 'withAgent';
    chat.assignedAgent = req.user._id;
    await chat.save();

    await chat.populate('customer', 'name email');
    await chat.populate('assignedAgent', 'name email');

    // Create system message
    const message = await Message.create({
      chat: chat._id,
      senderType: 'system',
      senderUser: null,
      content: `Agent ${req.user.name} has joined the chat.`,
    });

    // Broadcast update via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(`chat:${chat._id}`).emit('chat:agentJoined', {
        chatId: chat._id,
        agentName: req.user.name,
      });
      io.to(`chat:${chat._id}`).emit('chat:newMessage', {
        message: {
          _id: message._id,
          chat: chat._id,
          senderType: 'system',
          senderUser: null,
          content: message.content,
          timestamp: message.timestamp,
        },
      });
      // Notify other agents that this chat left the queue
      io.to('agents').emit('agent:chatAccepted', { chatId: chat._id });
    }

    res.json({ success: true, chat });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/chats/:chatId/resolve
 * Agent resolves a chat.
 */
const resolveChat = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    if (!isValidObjectId(chatId)) {
      return res.status(400).json({ success: false, message: 'Invalid chat ID' });
    }

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    if (chat.status === 'resolved') {
      return res.status(400).json({ success: false, message: 'Chat is already resolved' });
    }

    chat.status = 'resolved';
    chat.resolvedAt = new Date();
    await chat.save();

    await chat.populate('customer', 'name email');
    await chat.populate('assignedAgent', 'name email');

    // Create system message
    const message = await Message.create({
      chat: chat._id,
      senderType: 'system',
      senderUser: null,
      content: 'Chat has been resolved. Thank you!',
    });

    // Broadcast update via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(`chat:${chat._id}`).emit('chat:chatResolved', {
        chatId: chat._id,
      });
      io.to(`chat:${chat._id}`).emit('chat:newMessage', {
        message: {
          _id: message._id,
          chat: chat._id,
          senderType: 'system',
          senderUser: null,
          content: message.content,
          timestamp: message.timestamp,
        },
      });
    }

    res.json({ success: true, chat });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createChat,
  getChats,
  getChatQueue,
  getChatById,
  acceptChat,
  resolveChat,
};
