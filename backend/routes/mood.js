const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const Mood = require('../models/Mood');

// GET /api/mood - Get user mood history
router.get('/', authenticateAnonymous, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const moodHistory = await Mood.getUserMoodHistory(req.user._id, parseInt(days));

    res.status(200).json({
      success: true,
      data: {
        moods: moodHistory
      }
    });
  } catch (error) {
    console.error('Get mood history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching mood history'
    });
  }
});

// POST /api/mood - Add mood entry
router.post('/', authenticateAnonymous, async (req, res) => {
  try {
    const moodData = {
      ...req.body,
      user: req.user._id
    };

    const mood = new Mood(moodData);
    await mood.save();

    // Update user's current mood
    await req.user.updateMood(mood.mood.primary);

    res.status(201).json({
      success: true,
      message: 'Mood entry added successfully',
      data: {
        mood
      }
    });
  } catch (error) {
    console.error('Add mood entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding mood entry'
    });
  }
});

module.exports = router;