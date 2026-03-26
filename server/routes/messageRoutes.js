const express = require('express');
const { getMessages } = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router({ mergeParams: true });

// All message routes are protected
router.use(protect);

// Read-only: get message history for a chat
router.get('/', getMessages);

module.exports = router;
