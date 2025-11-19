const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Generate anonymous JWT token
const generateAnonymousToken = (anonymousId, deviceId) => {
  return jwt.sign(
    {
      anonymousId: anonymousId,
      deviceId: deviceId,
      type: 'anonymous'
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '30d'
    }
  );
};

// Generate anonymous user data
const generateAnonymousUser = (deviceId, preferences = {}) => {
  const adjectives = ['Brave', 'Calm', 'Bright', 'Gentle', 'Strong', 'Peaceful', 'Hopeful', 'Kind', 'Wise', 'Happy'];
  const nouns = ['Star', 'Moon', 'River', 'Mountain', 'Ocean', 'Forest', 'Garden', 'Sunrise', 'Rainbow', 'Meadow'];
  const numbers = Math.floor(Math.random() * 9999) + 1;

  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];

  return {
    anonymousId: crypto.randomBytes(16).toString('hex'),
    displayName: `${adjective}${noun}${numbers}`,
    deviceId: deviceId,
    preferredLanguage: preferences.preferredLanguage || 'en',
    ageGroup: preferences.ageGroup || null,
    region: preferences.region || null,
    encryptionKey: crypto.randomBytes(32).toString('hex'),
    fcmToken: preferences.fcmToken || null,
    consentGiven: preferences.consentGiven,
    termsAccepted: new Date(),
    privacyAccepted: new Date(),
    preferences: {
      notifications: preferences.notifications ?? true,
      soundEnabled: preferences.soundEnabled ?? true,
      darkMode: preferences.darkMode ?? false,
      fontSize: preferences.fontSize || 'medium'
    },
    currentMood: 'neutral',
    lastMoodUpdate: new Date(),
    circles: [],
    crisisFlags: {
      isAtRisk: false,
      lastCrisisAlert: null,
      escalationCount: 0
    },
    lastActiveAt: new Date(),
    totalSessions: 0,
    isActive: true,
    isOnline: false,
    createdAt: new Date(),
    updatedAt: new Date()
  };
};

// In-memory user storage (for testing without MongoDB)
const users = new Map();

// POST /api/auth/register - Anonymous user registration
router.post('/register', async (req, res) => {
  try {
    const {
      deviceId,
      preferredLanguage,
      ageGroup,
      region,
      consentGiven,
      fcmToken,
      preferences
    } = req.body;

    if (!consentGiven || consentGiven !== true) {
      return res.status(400).json({
        success: false,
        message: 'Consent is required for registration'
      });
    }

    // Check if user exists
    if (users.has(deviceId)) {
      const existingUser = users.get(deviceId);
      const token = generateAnonymousToken(existingUser.anonymousId, existingUser.deviceId);

      return res.status(200).json({
        success: true,
        message: 'User already exists',
        data: {
          user: existingUser,
          token: token,
          isNewUser: false
        }
      });
    }

    // Create new user
    const user = generateAnonymousUser(deviceId, {
      preferredLanguage,
      ageGroup,
      region,
      consentGiven,
      fcmToken,
      ...preferences
    });

    users.set(deviceId, user);

    // Generate token
    const token = generateAnonymousToken(user.anonymousId, user.deviceId);

    res.status(201).json({
      success: true,
      message: 'Anonymous user registered successfully',
      data: {
        user: user,
        token: token,
        isNewUser: true
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
});

// POST /api/auth/guest - Create guest session
router.post('/guest', async (req, res) => {
  try {
    const { language = 'en' } = req.body;
    const deviceId = 'guest_' + crypto.randomBytes(8).toString('hex');

    // Create guest user
    const user = generateAnonymousUser(deviceId, { preferredLanguage: language });

    // Generate short-lived token (1 hour)
    const token = jwt.sign(
      {
        anonymousId: user.anonymousId,
        deviceId: user.deviceId,
        type: 'guest'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(201).json({
      success: true,
      message: 'Guest session created',
      data: {
        user: user,
        token: token,
        isGuest: true,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour from now
      }
    });
  } catch (error) {
    console.error('Guest session error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating guest session'
    });
  }
});

// POST /api/auth/verify-token - Verify JWT token
router.post('/verify-token', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token is required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user in memory storage
    let user = null;
    for (const [key, value] of users.entries()) {
      if (value.anonymousId === decoded.anonymousId) {
        user = value;
        break;
      }
    }

    if (!user && decoded.type !== 'guest') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Token is valid',
      data: {
        user: user,
        tokenType: decoded.type
      }
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }

    console.error('Token verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during token verification'
    });
  }
});

module.exports = router;