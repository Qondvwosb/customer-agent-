const User = require('../models/User');
const Chat = require('../models/Chat');

/**
 * GET /api/agents
 * List all agent users.
 */
const getAgents = async (req, res, next) => {
  try {
    const agents = await User.find({ role: 'agent' }).select('name email isOnline createdAt');

    res.json({ success: true, agents });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/agents/stats
 * Get dashboard statistics for the agent panel.
 */
const getAgentStats = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [activeChats, waitingChats, resolvedToday, totalChats] = await Promise.all([
      Chat.countDocuments({ status: 'withAgent' }),
      Chat.countDocuments({ status: 'waitingForAgent' }),
      Chat.countDocuments({ status: 'resolved', resolvedAt: { $gte: today } }),
      Chat.countDocuments({}),
    ]);

    const myActiveChats = await Chat.countDocuments({
      assignedAgent: req.user._id,
      status: 'withAgent',
    });

    res.json({
      success: true,
      stats: {
        activeChats,
        waitingChats,
        resolvedToday,
        totalChats,
        myActiveChats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/agents/status
 * Toggle agent online/offline status.
 */
const updateAgentStatus = async (req, res, next) => {
  try {
    const { isOnline } = req.body;

    if (typeof isOnline !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isOnline must be a boolean',
      });
    }

    req.user.isOnline = isOnline;
    await req.user.save();

    res.json({
      success: true,
      user: req.user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAgents, getAgentStats, updateAgentStatus };
