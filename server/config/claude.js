const Anthropic = require('@anthropic-ai/sdk');
const { claudeApiKey } = require('./env');

let claudeClient = null;

const getClaudeClient = () => {
  if (!claudeClient) {
    if (!claudeApiKey) {
      throw new Error('CLAUDE_API_KEY is not set in environment variables');
    }
    claudeClient = new Anthropic({ apiKey: claudeApiKey });
  }
  return claudeClient;
};

module.exports = { getClaudeClient };
