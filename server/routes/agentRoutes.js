const express = require('express');
const { getAgents, getAgentStats, updateAgentStatus } = require('../controllers/agentController');
const { protect } = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// All agent routes are protected and agent-only
router.use(protect, roleMiddleware('agent'));

router.get('/', getAgents);
router.get('/stats', getAgentStats);
router.patch('/status', updateAgentStatus);

module.exports = router;
