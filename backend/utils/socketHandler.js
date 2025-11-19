const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔗 User connected: ${socket.id}`);

    // Join user to their personal room
    socket.on('join-user-room', (userId) => {
      socket.join(userId);
      console.log(`👤 User ${userId} joined their room`);
    });

    // Handle joining circles
    socket.on('join-circle', (circleId) => {
      socket.join(circleId);
      console.log(`👥 User joined circle: ${circleId}`);
    });

    // Handle leaving circles
    socket.on('leave-circle', (circleId) => {
      socket.leave(circleId);
      console.log(`👋 User left circle: ${circleId}`);
    });

    // Handle chat messages
    socket.on('send-message', (data) => {
      const { chatId, message } = data;

      // Broadcast to chat room
      socket.to(chatId).emit('receive-message', {
        ...message,
        timestamp: new Date()
      });
    });

    // Handle typing indicators
    socket.on('typing-start', (data) => {
      const { chatId, userId } = data;
      socket.to(chatId).emit('user-typing', { userId, isTyping: true });
    });

    socket.on('typing-stop', (data) => {
      const { chatId, userId } = data;
      socket.to(chatId).emit('user-typing', { userId, isTyping: false });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.id}`);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`❌ Socket error for ${socket.id}:`, error);
    });
  });

  console.log('🚀 Socket.IO handler initialized');
};

module.exports = socketHandler;