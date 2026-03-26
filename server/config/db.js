const dns = require('dns');
const mongoose = require('mongoose');
const { mongoUri } = require('./env');
const logger = require('../utils/logger');

// Use Google DNS to resolve MongoDB Atlas SRV records
dns.setServers(['8.8.8.8', '8.8.4.4']);

const connectDB = async () => {
  const maxRetries = 10;
  let attempt = 0;

  const tryConnect = async () => {
    attempt++;
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
      });
      logger.info(`MongoDB connected: ${conn.connection.host}`);
      return true;
    } catch (error) {
      logger.error(`MongoDB connection attempt ${attempt}/${maxRetries} failed: ${error.message}`);
      if (attempt < maxRetries) {
        logger.info(`Retrying in 5 seconds...`);
        await new Promise((r) => setTimeout(r, 5000));
        return tryConnect();
      }
      logger.error('Max retries reached. Server running without DB — some features unavailable.');
      return false;
    }
  };

  return tryConnect();
};

module.exports = connectDB;
