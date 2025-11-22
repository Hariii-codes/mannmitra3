const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const { Circle, CircleMember, User, Chat, ChatMessage } = require('../models');
const CircleMatcher = require('../services/circleMatcher');
const CircleModerator = require('../services/circleModerator');

// GET /api/circles/suggest - Get suggested circles for user
router.get('/suggest', authenticateAnonymous, async (req, res) => {
  try {
    const user = req.user;
    const userTags = req.query.tags ? req.query.tags.split(',') : [];

    const suggestedCircles = await CircleMatcher.findCirclesForUser(user, userTags);

    res.status(200).json({
      success: true,
      data: {
        circles: suggestedCircles,
        total: suggestedCircles.length
      }
    });
  } catch (error) {
    console.error('Error getting suggested circles:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching circle suggestions'
    });
  }
});

// POST /api/circles/join - Join a circle
router.post('/join', authenticateAnonymous, async (req, res) => {
  try {
    const { circleId, tags = [] } = req.body;
    const user = req.user;

    // Check if already a member
    const existingMembership = await CircleMember.findOne({
      where: {
        CircleId: circleId,
        UserId: user.id
      }
    });

    if (existingMembership) {
      return res.status(400).json({
        success: false,
        message: 'Already a member of this circle'
      });
    }

    // Get circle details
    const circle = await Circle.findOne({
      where: {
        id: circleId,
        status: 'active',
        isActive: true,
        isDeleted: false
      }
    });

    if (!circle) {
      return res.status(404).json({
        success: false,
        message: 'Circle not found'
      });
    }

    // Check if circle is full
    if (circle.currentMembers >= circle.maxMembers) {
      return res.status(400).json({
        success: false,
        message: 'Circle is full'
      });
    }

    // Add user to circle
    await CircleMember.create({
      CircleId: circleId,
      UserId: user.id,
      role: 'member',
      joinedAt: new Date(),
      isOnline: true,
      lastSeenAt: new Date()
    });

    // Update circle member count
    await circle.update({
      currentMembers: circle.currentMembers + 1,
      lastActivity: new Date()
    });

    res.status(200).json({
      success: true,
      message: 'Successfully joined circle',
      data: {
        circle: circle,
        membership: {
          role: 'member',
          joinedAt: new Date()
        }
      }
    });

  } catch (error) {
    console.error('Error joining circle:', error);
    res.status(500).json({
      success: false,
      message: 'Server error joining circle'
    });
  }
});

// POST /api/circles/create - Create a new circle
router.post('/create', authenticateAnonymous, async (req, res) => {
  try {
    const { tags = [] } = req.body;
    const user = req.user;

    const circle = await CircleMatcher.createCircleForUser(user, tags);

    res.status(201).json({
      success: true,
      message: 'Circle created successfully',
      data: {
        circle: circle
      }
    });

  } catch (error) {
    console.error('Error creating circle:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating circle'
    });
  }
});

// GET /api/circles/:id/messages - Get circle messages
router.get('/:id/messages', authenticateAnonymous, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    const user = req.user;

    // Verify user is a member of the circle
    const membership = await CircleMember.findOne({
      where: {
        CircleId: id,
        UserId: user.id
      }
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'Not a member of this circle'
      });
    }

    // Get messages
    const messages = await ChatMessage.findAll({
      where: {
        CircleId: id
      },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['displayName', 'avatar']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.status(200).json({
      success: true,
      data: {
        messages: messages.reverse(), // Return oldest first
        total: messages.length
      }
    });

  } catch (error) {
    console.error('Error getting circle messages:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching messages'
    });
  }
});

// POST /api/circles/:id/messages - Send a message to circle
router.post('/:id/messages', authenticateAnonymous, async (req, res) => {
  try {
    const { id } = req.params;
    const { content, messageType = 'text' } = req.body;
    const user = req.user;

    // Verify user is a member
    const membership = await CircleMember.findOne({
      where: {
        CircleId: id,
        UserId: user.id
      }
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'Not a member of this circle'
      });
    }

    // Create message
    const message = await ChatMessage.create({
      CircleId: id,
      senderId: user.id,
      content: content,
      messageType: messageType,
      senderType: 'user',
      senderName: user.displayName,
      timestamp: new Date()
    });

    // Update member last seen
    await membership.update({
      lastSeenAt: new Date(),
      isOnline: true
    });

    // Update circle activity
    await Circle.update(
      {
        lastActivity: new Date(),
        totalMessages: require('sequelize').literal('totalMessages + 1')
      },
      { where: { id } }
    );

    // Get circle for moderation
    const circle = await Circle.findByPk(id);

    // Process message for moderation (async)
    setImmediate(async () => {
      try {
        const io = require('../app').get('io'); // Get Socket.io instance
        const aiResponses = await CircleModerator.processMessage(message, circle, io);

        // Send AI responses if any
        for (const aiResponse of aiResponses) {
          const savedMessage = await ChatMessage.create({
            CircleId: id,
            content: aiResponse.content,
            messageType: 'text',
            senderType: 'ai',
            senderName: aiResponse.senderName,
            timestamp: new Date(),
            isModerator: true,
            metadata: aiResponse.metadata
          });

          // Emit to circle room
          io.to(`circle_${id}`).emit('new_message', {
            id: savedMessage.id,
            content: savedMessage.content,
            senderType: 'ai',
            senderName: savedMessage.senderName,
            timestamp: savedMessage.timestamp,
            isModerator: true
          });
        }
      } catch (error) {
        console.error('Error in async moderation:', error);
      }
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: {
        message: message
      }
    });

  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sending message'
    });
  }
});

// GET /api/circles - Get available circles (legacy endpoint)
router.get('/', async (req, res) => {
  try {
    const mockCircles = [
      {
        id: 1,
        name: 'Anxiety Support',
        description: 'A safe space to share experiences and coping strategies',
        type: 'anxiety',
        maxMembers: 30,
        currentMembers: 12,
        isPrivate: false,
        guidelines: ['Share experiences', 'Offer coping strategies', 'Be supportive'],
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 2,
        name: 'Depression Support',
        description: 'A community for those dealing with depression and related challenges',
        type: 'depression',
        maxMembers: 25,
        currentMembers: 18,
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
  } catch (error) {
    console.error('Get circles error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching circles'
    });
  }
});

// POST /api/circles/:circleId/join - Join a circle
router.post('/:circleId/join', authenticateAnonymous, async (req, res) => {
  try {
    const { circleId } = req.params;
    const userId = req.user._id;

    // Mock join functionality - in production would check if user exists in circle members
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
  } catch (error) {
    console.error('Join circle error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error joining circle'
    });
  }
});

module.exports = router;