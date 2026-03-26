const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret } = require('../config/env');
const logger = require('../utils/logger');

/**
 * Socket.io authentication middleware.
 * Verifies JWT from socket.handshake.auth.token
 */
const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      logger.warn('Socket connection rejected: no token');
      return next(new Error('Authentication required'));
    }

    // Verify JWT
    const decoded = jwt.verify(token, jwtSecret);

    // Fetch user
    const user = await User.findById(decoded.userId);
    if (!user) {
      logger.warn('Socket connection rejected: user not found');
      return next(new Error('User not found'));
    }

    // Attach user to socket
    socket.user = user;
    logger.info(`Socket authenticated: ${user.name} (${user.role})`);
    next();
  } catch (error) {
    logger.warn('Socket auth error:', error.message);
    next(new Error('Invalid token'));
  }
};

module.exports = { socketAuth };
