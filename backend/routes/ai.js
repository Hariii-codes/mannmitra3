const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');

// POST /api/ai/chat - AI chatbot endpoint
router.post('/chat', authenticateAnonymous, async (req, res) => {
  try {
    const { message } = req.body;

    // Simple AI response (would integrate with actual AI service)
    const responses = [
      "I'm here to listen. Can you tell me more about how you're feeling?",
      "Thank you for sharing that with me. It takes courage to open up.",
      "I understand you're going through a difficult time. You're not alone in this.",
      "Your feelings are valid. Let's talk about what might help you feel better."
    ];

    const aiResponse = responses[Math.floor(Math.random() * responses.length)];

    res.status(200).json({
      success: true,
      data: {
        response: aiResponse,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error processing AI chat'
    });
  }
});

module.exports = router;