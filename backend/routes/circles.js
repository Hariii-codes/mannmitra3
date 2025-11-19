const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const Circle = require('../models/Circle');

// GET /api/circles - Get available circles
router.get('/', authenticateAnonymous, async (req, res) => {
  try {
    const { type, ageGroup, language } = req.query;
    const circles = await Circle.findAvailableCircles(type, ageGroup, language);

    res.status(200).json({
      success: true,
      data: {
        circles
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

module.exports = router;