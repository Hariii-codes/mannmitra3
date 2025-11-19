const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');

// GET /api/therapist/available - Get available therapists
router.get('/available', async (req, res) => {
  try {
    // Mock therapist data
    const therapists = [
      {
        id: 1,
        name: "Dr. Priya Sharma",
        specialization: "Anxiety & Depression",
        experience: "8 years",
        languages: ["English", "Hindi"],
        available: true
      },
      {
        id: 2,
        name: "Dr. Rahul Kumar",
        specialization: "Stress Management",
        experience: "10 years",
        languages: ["English", "Hindi", "Bengali"],
        available: true
      }
    ];

    res.status(200).json({
      success: true,
      data: {
        therapists
      }
    });
  } catch (error) {
    console.error('Get therapists error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching therapists'
    });
  }
});

module.exports = router;