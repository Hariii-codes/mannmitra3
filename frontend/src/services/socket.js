import io from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.userId = null;
  }

  connect(token) {
    if (this.socket) {
      this.socket.disconnect();
    }

    const serverUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5005';

    this.socket = io(serverUrl, {
      auth: {
        token
      },
      transports: ['websocket', 'polling']
    });

    this.socket.on('connect', () => {
      console.log('Connected to socket server:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from socket server');
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinUserRoom(userId) {
    this.userId = userId;
    if (this.socket) {
      this.socket.emit('join-user-room', userId);
    }
  }

  joinCircle(circleId) {
    if (this.socket) {
      this.socket.emit('join-circle', circleId);
    }
  }

  leaveCircle(circleId) {
    if (this.socket) {
      this.socket.emit('leave-circle', circleId);
    }
  }

  sendMessage(chatId, message) {
    if (this.socket) {
      this.socket.emit('send-message', { chatId, message });
    }
  }

  startTyping(chatId, userId) {
    if (this.socket) {
      this.socket.emit('typing-start', { chatId, userId });
    }
  }

  stopTyping(chatId, userId) {
    if (this.socket) {
      this.socket.emit('typing-stop', { chatId, userId });
    }
  }

  onMessage(callback) {
    if (this.socket) {
      this.socket.on('receive-message', callback);
    }
  }

  onUserTyping(callback) {
    if (this.socket) {
      this.socket.on('user-typing', callback);
    }
  }

  // Remove event listeners
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

const socketService = new SocketService();
export default socketService;