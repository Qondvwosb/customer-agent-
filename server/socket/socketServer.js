const { Server } = require('socket.io');
const { socketAuth } = require('./socketAuth');
const { registerHandlers } = require('./socketHandlers');
const { clientUrl } = require('../config/env');
const logger = require('../utils/logger');

/**
 * Initialize Socket.io server and attach to HTTP server.
 *
 * @param {Object} httpServer - Node.js HTTP server instance
 * @returns {Object} Socket.io server instance
 */
const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Apply authentication middleware
  io.use(socketAuth);

  // Handle new connections
  io.on('connection', (socket) => {
    logger.info(`New socket connection: ${socket.user.name} (${socket.id})`);
    registerHandlers(io, socket);
  });

  logger.info('Socket.io server initialized');

  return io;
};

module.exports = { initializeSocket };
