const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const Chat = require('../models/Chat');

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

module.exports = router;