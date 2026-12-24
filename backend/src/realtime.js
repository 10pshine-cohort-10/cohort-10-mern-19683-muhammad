const { Server } = require('socket.io');
const config = require('./config');
const logger = require('./logger');
const authService = require('./services/authService');

let io = null;

// Starts Socket.IO on the HTTP server. Each logged-in user joins a private room.
function init(httpServer) {
  io = new Server(httpServer, { cors: { origin: config.clientOrigin } });

  io.use((socket, next) => {
    try {
      socket.data.userId = authService.verifyToken(socket.handshake.auth && socket.handshake.auth.token).id;
      next();
    } catch (err) {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.userId}`);
    logger.debug({ userId: socket.data.userId }, 'socket connected');
  });
  return io;
}

// Tells every open tab of one user that their notes changed.
function emit(userId, event, payload) {
  if (io) io.to(`user:${userId}`).emit(event, payload);
}

module.exports = { init, emit };
