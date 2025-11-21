const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const Chat = require('../models/Chat');
const { v4: uuidv4 } = require('uuid');

// GET /api/chat - Get user chats
router.get('/', authenticateAnonymous, async (req, res) => {
  try {
    const chats = await Chat.findUserChats(req.user._id);

    res.status(200).json({
      success: true,
      data: {
        chats
      }
    });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching chats'
    });
  }
});

// POST /api/chat - Create new chat
router.post('/', authenticateAnonymous, async (req, res) => {
  try {
    const { type = 'ai-support', circleId } = req.body;

    const chatData = {
      type,
      CircleId: circleId || null,
      sessionInfo: {
        startedAt: new Date(),
        reason: type === 'ai-support' ? 'ai_conversation' : 'circle_chat'
      },
      status: 'active'
    };

    const chat = await Chat.create(chatData);

    // Add current user as participant
    const ChatParticipant = require('../models/Chat').ChatParticipant;
    await ChatParticipant.create({
      ChatId: chat.id,
      UserId: req.user._id,
      role: 'user'
    });

    res.status(201).json({
      success: true,
      message: 'Chat created successfully',
      data: {
        chat
      }
    });
  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating chat'
    });
  }
});

// GET /api/chat/:chatId/messages - Get chat messages
router.get('/:chatId/messages', authenticateAnonymous, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Verify user is participant in this chat
    const chat = await Chat.findOne({
      where: { id: chatId },
      include: [{
        model: require('../models/Chat').ChatParticipant,
        as: 'participants',
        where: { UserId: req.user._id }
      }]
    });

    if (!chat) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this chat'
      });
    }

    const ChatMessage = require('../models/Chat').ChatMessage;
    const messages = await ChatMessage.findAll({
      where: { ChatId: chatId },
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.status(200).json({
      success: true,
      data: {
        messages
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching messages'
    });
  }
});

// POST /api/chat/:chatId/messages - Send message
router.post('/:chatId/messages', authenticateAnonymous, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { content, messageType = 'text' } = req.body;

    // Verify user is participant in this chat
    const chat = await Chat.findOne({
      where: { id: chatId },
      include: [{
        model: require('../models/Chat').ChatParticipant,
        as: 'participants',
        where: { UserId: req.user._id }
      }]
    });

    if (!chat) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this chat'
      });
    }

    const messageData = {
      content,
      messageType,
      sender: req.user._id,
      senderType: 'user'
    };

    const message = await chat.addMessage(messageData);

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: {
        message
      }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sending message'
    });
  }
});

module.exports = router;