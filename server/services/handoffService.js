const logger = require('../utils/logger');

/**
 * Handoff detection keywords and patterns.
 * These supplement the AI's own [HANDOFF_REQUIRED] tag detection.
 */
const HANDOFF_KEYWORDS = [
  'speak to a human',
  'talk to a person',
  'real person',
  'human agent',
  'speak to someone',
  'talk to agent',
  'transfer me',
  'connect me to',
  'representative',
  'live agent',
  'real agent',
  'not a bot',
  'stop being a bot',
];

const FRUSTRATION_PATTERNS = [
  /this is (useless|pointless|terrible|awful)/i,
  /you('re| are) (useless|terrible|not helping|stupid)/i,
  /i('m| am) (so )?(frustrated|angry|upset|furious)/i,
  /what the (hell|heck|f)/i,
  /for (god|goodness) sake/i,
];

/**
 * Check if a customer message indicates handoff is needed.
 * This runs BEFORE sending to AI as an early-exit optimization.
 *
 * @param {string} message - Customer message content
 * @returns {{ shouldHandoff: boolean, reason: string|null }}
 */
const checkForHandoff = (message) => {
  const lowerMessage = message.toLowerCase();

  // Check explicit handoff keywords
  for (const keyword of HANDOFF_KEYWORDS) {
    if (lowerMessage.includes(keyword)) {
      logger.info(`Handoff triggered by keyword: "${keyword}"`);
      return {
        shouldHandoff: true,
        reason: `Customer requested human agent (keyword: "${keyword}")`,
      };
    }
  }

  // Check frustration patterns
  for (const pattern of FRUSTRATION_PATTERNS) {
    if (pattern.test(message)) {
      logger.info(`Handoff triggered by frustration pattern`);
      return {
        shouldHandoff: true,
        reason: 'Customer appears frustrated — transferring to human agent',
      };
    }
  }

  return { shouldHandoff: false, reason: null };
};

module.exports = { checkForHandoff };
