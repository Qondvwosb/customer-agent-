const chalk = require !== undefined ? null : null; // Optional

const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const currentLevel = process.env.NODE_ENV === 'production' ? 'warn' : 'debug';

const shouldLog = (level) => levels[level] <= levels[currentLevel];

const timestamp = () => new Date().toISOString();

const logger = {
  error: (...args) => {
    if (shouldLog('error')) console.error(`[${timestamp()}] ❌ ERROR:`, ...args);
  },
  warn: (...args) => {
    if (shouldLog('warn')) console.warn(`[${timestamp()}] ⚠️  WARN:`, ...args);
  },
  info: (...args) => {
    if (shouldLog('info')) console.log(`[${timestamp()}] ℹ️  INFO:`, ...args);
  },
  debug: (...args) => {
    if (shouldLog('debug')) console.log(`[${timestamp()}] 🐛 DEBUG:`, ...args);
  },
};

module.exports = logger;
