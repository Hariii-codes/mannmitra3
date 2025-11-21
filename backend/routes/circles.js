const express = require('express');
const { DataTypes } = require('sequelize');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const { sequelize } = require('../config/database');

// GET /api/circles - Get available circles
router.get('/', authenticateAnonymous, async (req, res) => {
  try {
    // Return mock circles data for now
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