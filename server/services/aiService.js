const { claudeApiKey, claudeModel } = require('../config/env');
const logger = require('../utils/logger');

/**
 * System prompt for the AI support assistant.
 */
const SYSTEM_PROMPT = `You are a helpful, friendly customer support AI assistant. Your role is to:

1. Answer customer questions clearly and concisely.
2. Help troubleshoot common issues.
3. Provide product/service information when asked.
4. Be empathetic and professional at all times.

IMPORTANT - When you detect ANY of the following, you MUST respond with EXACTLY the tag [HANDOFF_REQUIRED] at the START of your message, followed by a brief explanation:
- The customer explicitly asks to speak to a human agent
- The customer is frustrated, angry, or uses profanity
- The question requires accessing account-specific data you don't have
- The issue involves billing disputes, refunds, or payment problems
- The question is too complex or specific for you to answer confidently
- The customer has asked the same question more than twice (indicating your answers aren't helping)

Example handoff response:
"[HANDOFF_REQUIRED] I understand your frustration. Let me connect you with a human agent who can better assist you with this billing issue."

For all other cases, provide a helpful, natural response.`;

// ============================================================
//  MOCK AI — Used when no Claude API key is configured
// ============================================================
const MOCK_RESPONSES = [
  "Hi there! 👋 I'm your AI support assistant. How can I help you today?",
  "Thanks for reaching out! I'd be happy to help. Could you tell me more about your issue?",
  "I understand your concern. Let me look into that for you. Our service includes 24/7 support, automatic backups, and premium features. Is there a specific area you'd like to know more about?",
  "Great question! Here's what I can tell you:\n\n• Our plans start at $9.99/month\n• Free trial available for 14 days\n• Cancel anytime, no commitments\n\nWould you like help signing up?",
  "I've checked on that for you. Everything looks good on our end. If you're still experiencing issues, could you try clearing your browser cache and trying again?",
  "That's a really good point! I'll make a note of your feedback. Is there anything else I can help you with today?",
  "Absolutely! I can help with that. Here are the steps:\n\n1. Go to your account settings\n2. Click on 'Preferences'\n3. Update your information\n4. Click 'Save'\n\nLet me know if you need further assistance!",
  "I appreciate your patience! Based on what you've described, I'd recommend checking our help center at help.example.com for detailed guides. Would you like me to help with anything else?",
];

let mockIndex = 0;

const getMockResponse = (customerMessage) => {
  const lower = customerMessage.toLowerCase();

  // Check for handoff triggers in mock mode too
  if (
    lower.includes('human') ||
    lower.includes('real person') ||
    lower.includes('agent') ||
    lower.includes('speak to someone')
  ) {
    return {
      content:
        "Of course! I'll connect you with a human agent right away. They'll be able to assist you personally.",
      handoffRequired: true,
      handoffReason: 'Customer requested human agent',
    };
  }

  // Cycle through mock responses
  const response = MOCK_RESPONSES[mockIndex % MOCK_RESPONSES.length];
  mockIndex++;

  return {
    content: response,
    handoffRequired: false,
    handoffReason: null,
  };
};

// ============================================================
//  REAL AI — Uses Claude API
// ============================================================
const getRealAiResponse = async (conversationHistory) => {
  const { getClaudeClient } = require('../config/claude');
  const client = getClaudeClient();

  const messages = conversationHistory.map((msg) => ({
    role: msg.senderType === 'customer' ? 'user' : 'assistant',
    content: msg.content,
  }));

  const response = await client.messages.create({
    model: claudeModel,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages,
  });

  const aiContent = response.content[0].text;
  const handoffRequired = aiContent.startsWith('[HANDOFF_REQUIRED]');
  let cleanContent = aiContent;
  let handoffReason = null;

  if (handoffRequired) {
    cleanContent = aiContent.replace('[HANDOFF_REQUIRED]', '').trim();
    handoffReason = cleanContent.substring(0, 200);
  }

  return { content: cleanContent, handoffRequired, handoffReason };
};

// ============================================================
//  MAIN EXPORT — auto-selects mock or real based on API key
// ============================================================
const isClaudeConfigured = claudeApiKey && claudeApiKey !== 'your_claude_api_key_here';

const getAiResponse = async (conversationHistory) => {
  try {
    if (!isClaudeConfigured) {
      logger.info('Using MOCK AI (no Claude API key configured)');
      const lastMessage = conversationHistory[conversationHistory.length - 1];
      return getMockResponse(lastMessage?.content || '');
    }

    return await getRealAiResponse(conversationHistory);
  } catch (error) {
    logger.error('AI error:', error.message);
    return {
      content:
        "I'm sorry, I'm having trouble right now. Let me connect you with a human agent who can help.",
      handoffRequired: true,
      handoffReason: 'AI service unavailable',
    };
  }
};

if (!isClaudeConfigured) {
  logger.warn('⚠️  CLAUDE_API_KEY not set — using MOCK AI responses');
}

module.exports = { getAiResponse };
