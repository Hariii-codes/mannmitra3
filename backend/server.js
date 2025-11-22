const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const { sequelize, initModels } = require('./models');
const { connectDB, connectRedis } = require('./config/database');
const { globalErrorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const chatRoutes = require('./routes/chat');
const moodRoutes = require('./routes/mood');
const circleRoutes = require('./routes/circles');
const aiRoutes = require('./routes/ai');
const escalationRoutes = require('./routes/escalation');
const therapistRoutes = require('./routes/therapists');
const storiesRoutes = require('./routes/stories');
const hotlinesRoutes = require('./routes/hotlines');

const socketHandler = require('./utils/socketHandler');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:3002"
    ],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    error: 'Too many requests from this IP, please try again later.'
  }
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.use(limiter);
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002"
  ],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/mood', moodRoutes);
app.use('/api/circles', circleRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/escalation', escalationRoutes);
app.use('/api/therapist', therapistRoutes);
app.use('/api/therapists', therapistRoutes);
app.use('/api/stories', storiesRoutes);
app.use('/api/hotlines', hotlinesRoutes);

// Socket.IO handling
socketHandler(io);

// Error handling middleware
app.use(globalErrorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5003;

// Start server
const startServer = async () => {
  try {
    // Connect to PostgreSQL database
    await connectDB();

    // Initialize models and associations
    await initModels();

    // Connect to Redis
    const redisClient = await connectRedis();
    if (redisClient) {
      // Make Redis client available globally for caching
      global.redisClient = redisClient;
    }

    server.listen(PORT, () => {
      console.log(`🚀 MannMitra API Server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
      console.log(`💾 Database: PostgreSQL`);
      console.log(`🔗 Health Check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🔄 SIGTERM received, shutting down gracefully');
  server.close(async () => {
    await sequelize.close();
    if (global.redisClient) {
      await global.redisClient.quit();
    }
    console.log('✅ Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('🔄 SIGINT received, shutting down gracefully');
  server.close(async () => {
    await sequelize.close();
    if (global.redisClient) {
      await global.redisClient.quit();
    }
    console.log('✅ Process terminated');
    process.exit(0);
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err);
  server.close(() => {
    console.error('✅ Server closed due to unhandled rejection');
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  process.exit(1);
});

startServer();

module.exports = app;