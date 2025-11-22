const express = require('express');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');
const MannMitraAI = require('./services/mannmitra-ai'); // Updated CORS config v2
const aiRoutes = require('./routes/ai');

// Load environment variables
require('dotenv').config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Basic middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});

// AI Routes
app.use('/api/ai', aiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Serve test file
app.get('/test', (req, res) => {
  res.sendFile(require('path').join(__dirname, 'test.html'));
});

// Simple auth endpoint - returns mock data
app.post('/api/auth/register', (req, res) => {
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        _id: 'mock-user-123',
        anonymousId: 'anon-' + Math.random().toString(36).substr(2, 9),
        displayName: 'Anonymous User'
      },
      token: 'mock-jwt-token-' + Math.random().toString(36).substr(2, 9)
    }
  });
});

app.post('/api/auth/login', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        _id: 'mock-user-123',
        anonymousId: 'anon-' + Math.random().toString(36).substr(2, 9),
        displayName: 'Anonymous User'
      },
      token: 'mock-jwt-token-' + Math.random().toString(36).substr(2, 9)
    }
  });
});

// Guest login endpoint - quick login
app.post('/api/auth/guest', (req, res) => {
  const { language = 'en' } = req.body;

  res.status(200).json({
    success: true,
    message: 'Guest login successful',
    data: {
      user: {
        _id: 'guest-user-' + Math.random().toString(36).substr(2, 9),
        anonymousId: 'guest-' + Math.random().toString(36).substr(2, 9),
        displayName: 'Guest User',
        preferredLanguage: language
      },
      token: 'guest-jwt-token-' + Math.random().toString(36).substr(2, 9)
    }
  });
});

// Simple mood endpoint - stores in memory
let moodEntries = [];

app.post('/api/mood', (req, res) => {
  const { mood, thoughtsText } = req.body;
  const entry = {
    id: Date.now(),
    ...mood,
    thoughtsText,
    createdAt: new Date()
  };
  moodEntries.push(entry);

  res.status(201).json({
    success: true,
    message: 'Mood entry added successfully',
    data: {
      mood: entry
    }
  });
});

app.get('/api/mood', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      moods: moodEntries.slice(-10) // Last 10 entries
    }
  });
});


// Chat endpoints - store in memory
let chats = [];

// Create new chat
app.post('/api/chat', (req, res) => {
  const { type, circleId } = req.body;

  const newChat = {
    id: `chat_${Date.now()}`,
    type: type || 'ai-support',
    CircleId: circleId || null,
    participantIds: ['mock-user-123'],
    sessionInfo: {
      startedAt: new Date(),
      reason: type === 'ai-support' ? 'ai_conversation' : 'circle_chat'
    },
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  chats.push(newChat);

  res.status(201).json({
    success: true,
    message: 'Chat created successfully',
    data: {
      chat: newChat
    }
  });
});

// Get all chats for user
app.get('/api/chat', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      chats: chats
    }
  });
});

// Messages endpoints - store in memory
let messages = {};

// Get messages for a chat
app.get('/api/chat/:chatId/messages', (req, res) => {
  const { chatId } = req.params;
  const chatMessages = messages[chatId] || [];

  res.status(200).json({
    success: true,
    data: {
      messages: chatMessages,
      chatId: chatId
    }
  });
});

// Send message to a chat
app.post('/api/chat/:chatId/messages', (req, res) => {
  const { chatId } = req.params;
  const { content, type = 'text' } = req.body;

  if (!messages[chatId]) {
    messages[chatId] = [];
  }

  const newMessage = {
    id: Date.now(),
    chatId: chatId,
    content: content,
    type: type,
    senderId: 'mock-user-123',
    senderName: 'Anonymous User',
    timestamp: new Date(),
    _id: `msg_${Date.now()}`
  };

  messages[chatId].push(newMessage);

  // Emit via Socket.io for real-time updates
  io.emit(`message-${chatId}`, newMessage);

  res.status(201).json({
    success: true,
    message: 'Message sent successfully',
    data: {
      message: newMessage
    }
  });
});

// Simple circles endpoint - returns mock data
app.get('/api/circles', (req, res) => {
  const mockCircles = [
    {
      id: 1,
      name: 'General Support',
      description: 'A safe space for general emotional support and sharing',
      type: 'general',
      maxMembers: 50,
      currentMembers: 12,
      isPrivate: false,
      guidelines: ['Be respectful', 'Maintain confidentiality', 'Support others'],
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 2,
      name: 'Anxiety & Stress',
      description: 'For those dealing with anxiety and stress management',
      type: 'anxiety',
      maxMembers: 30,
      currentMembers: 8,
      isPrivate: false,
      guidelines: ['Share experiences', 'Offer coping strategies', 'Be supportive'],
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 3,
      name: 'Student Support',
      description: 'Academic stress, exam pressure, and student life challenges',
      type: 'students',
      maxMembers: 40,
      currentMembers: 15,
      isPrivate: false,
      guidelines: ['Study tips welcome', 'Share stress management', 'Peer support'],
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  res.status(200).json({
    success: true,
    data: {
      circles: mockCircles
    }
  });
});

app.post('/api/circles/:circleId/join', (req, res) => {
  const { circleId } = req.params;

  const circleData = {
    id: parseInt(circleId),
    name: circleId === '1' ? 'General Support' :
          circleId === '2' ? 'Anxiety & Stress' : 'Student Support',
    description: 'Successfully joined support circle',
    chatId: `circle_chat_${circleId}`
  };

  res.status(200).json({
    success: true,
    message: 'Successfully joined circle',
    data: {
      circle: circleData,
      chatId: circleData.chatId
    }
  });
});

// Socket.IO handling
io.on('connection', (socket) => {
  console.log(`🔗 User connected: ${socket.id}`);

  socket.on('join-user-room', (userId) => {
    socket.join(userId);
    console.log(`👤 User ${userId} joined their room`);
  });

  socket.on('join-circle', (circleId) => {
    socket.join(circleId);
    console.log(`👥 User joined circle: ${circleId}`);
  });

  socket.on('send-message', (data) => {
    const { chatId, message } = data;
    socket.to(chatId).emit('receive-message', {
      ...message,
      timestamp: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log(`🔌 User disconnected: ${socket.id}`);
  });
});

// Initialize AI Service
const aiService = new MannMitraAI();

// Intelligent AI endpoint
app.post('/api/ai/chat', async (req, res) => {
  const { message, userId = 'mock-user-123', language = 'en' } = req.body;

  console.log(`🤖 AI Request from user ${userId}:`, message);

  try {
    const aiResponse = await aiService.generateResponse(userId, message, language);

    console.log(`🤖 AI Response (${aiResponse.detectedLanguage}):`,
      aiResponse.response.substring(0, 100) + '...');

    res.status(200).json({
      success: true,
      data: {
        response: aiResponse.response,
        timestamp: new Date(),
        metadata: {
          isCrisis: aiResponse.isCrisis,
          detectedLanguage: aiResponse.detectedLanguage,
          hasContext: aiResponse.hasContext,
          error: aiResponse.error || false
        }
      }
    });

  } catch (error) {
    console.error('❌ AI Service Error:', error);
    res.status(500).json({
      success: false,
      message: 'AI service temporarily unavailable',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get conversation insights endpoint
app.get('/api/ai/insights/:userId', (req, res) => {
  const { userId } = req.params;
  const insights = aiService.getConversationSummary(userId);

  res.status(200).json({
    success: true,
    data: {
      insights: insights
    }
  });
});

// Clear conversation history for privacy
app.delete('/api/ai/conversation/:userId', (req, res) => {
  const { userId } = req.params;
  aiService.clearConversationHistory(userId);

  res.status(200).json({
    success: true,
    message: 'Conversation history cleared successfully'
  });
});

const PORT = process.env.PORT || 5003;

server.listen(PORT, () => {
  console.log(`🚀 MannMitra Simple API Server running on port ${PORT}`);
  console.log(`📊 Health Check: http://localhost:${PORT}/health`);
  console.log(`🤖 AI Service: Fully Enabled - Intelligent Emotional Support Active`);
});

module.exports = app;