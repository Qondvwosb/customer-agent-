const express = require('express');
const {
  createChat,
  getChats,
  getChatQueue,
  getChatById,
  acceptChat,
  resolveChat,
} = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// All chat routes are protected
router.use(protect);

// Customer creates a chat
router.post('/', roleMiddleware('customer'), createChat);

// Both roles can list chats (filtered by role in controller)
router.get('/', getChats);

// Agent-only: get waiting queue (must be before /:chatId to avoid conflict)
router.get('/queue', roleMiddleware('agent'), getChatQueue);

// Both roles: get single chat
router.get('/:chatId', getChatById);

// Agent-only: accept and resolve
router.patch('/:chatId/accept', roleMiddleware('agent'), acceptChat);
router.patch('/:chatId/resolve', roleMiddleware('agent'), resolveChat);

module.exports = router;
