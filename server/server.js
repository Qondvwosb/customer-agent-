const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initializeSocket } = require('./socket/socketServer');
const { port } = require('./config/env');
const logger = require('./utils/logger');

/**
 * Server entry point.
 * 1. Connect to MongoDB
 * 2. Create HTTP server from Express app
 * 3. Attach Socket.io
 * 4. Start listening
 */
const startServer = async () => {
  // Connect to database
  await connectDB();

  // Create HTTP server (needed for Socket.io to share the same port)
  const httpServer = http.createServer(app);

  // Initialize Socket.io
  const io = initializeSocket(httpServer);

  // Make io accessible in routes/controllers if needed
  app.set('io', io);

  // Start listening
  httpServer.listen(port, () => {
    logger.info(`
  ╔════════════════════════════════════════════════╗
  ║   🚀 Customer Agent Server                    ║
  ║   Port:     ${String(port).padEnd(35)}║
  ║   Mode:     ${String(process.env.NODE_ENV || 'development').padEnd(35)}║
  ║   API:      http://localhost:${port}/api       ║
  ║   Health:   http://localhost:${port}/api/health║
  ║   Socket:   ws://localhost:${port}             ║
  ╚════════════════════════════════════════════════╝
    `);
  });
};

startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
