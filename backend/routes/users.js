const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const { User } = require('../models');

// GET /api/users/profile - Get user profile
router.get('/profile', authenticateAnonymous, async (req, res) => {
  try {
    const user = req.user;

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON()
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching profile'
    });
  }
});

// PUT /api/users/profile - Update user profile
router.put('/profile', authenticateAnonymous, async (req, res) => {
  try {
    const user = req.user;
    const { preferences, preferredLanguage, region } = req.body;

    // Update allowed fields only
    if (preferences) user.preferences = { ...user.preferences, ...preferences };
    if (preferredLanguage) user.preferredLanguage = preferredLanguage;
    if (region) user.region = region;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: user.toJSON()
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating profile'
    });
  }
});

// GET /api/users/online - Get online users count
router.get('/online', async (req, res) => {
  try {
    const onlineCount = await User.count({ where: { isOnline: true, isActive: true } });

    res.status(200).json({
      success: true,
      data: {
        onlineCount
      }
    });
  } catch (error) {
    console.error('Get online users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching online users'
    });
  }
});

module.exports = router;