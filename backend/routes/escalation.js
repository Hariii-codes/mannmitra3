const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');

// POST /api/escalation/crisis - Handle crisis escalation
router.post('/crisis', authenticateAnonymous, async (req, res) => {
  try {
    const { severity, message } = req.body;

    // Update user crisis flags
    await req.user.incrementCrisisCount();

    res.status(200).json({
      success: true,
      message: 'Crisis support activated',
      data: {
        escalated: true,
        supportContacts: [
          {
            name: "National Suicide Prevention Helpline",
            phone: "9152987821",
            available24h: true
          },
          {
            name: "Samaritans Mumbai",
            phone: "9152987821",
            available24h: true
          }
        ]
      }
    });
  } catch (error) {
    console.error('Crisis escalation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during crisis escalation'
    });
  }
});

module.exports = router;