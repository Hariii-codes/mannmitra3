const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/UserFile');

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

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token is required'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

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

    // Validation
    if (!deviceId) {
      return res.status(400).json({
        success: false,
        message: 'Device ID is required'
      });
    }

    if (!consentGiven || consentGiven !== true) {
      return res.status(400).json({
        success: false,
        message: 'Consent is required for registration'
      });
    }

    // Check if user already exists
    let user = await User.findOne({ deviceId });

    if (user && !user.isDeleted) {
      // Return existing user
      const token = generateAnonymousToken(user.anonymousId, user.deviceId);

      return res.status(200).json({
        success: true,
        message: 'User already exists',
        data: {
          user: user.toJSON(),
          token: token,
          isNewUser: false
        }
      });
    }

    // Create new user
    const userData = {
      deviceId,
      preferredLanguage: preferredLanguage || 'en',
      ageGroup: ageGroup || null,
      region: region || null,
      fcmToken: fcmToken || null,
      consentGiven: consentGiven,
      preferences: preferences || {}
    };

    user = await User.create(userData);
    const token = generateAnonymousToken(user.anonymousId, user.deviceId);

    res.status(201).json({
      success: true,
      message: 'Anonymous user registered successfully',
      data: {
        user: user.toJSON(),
        token: token,
        isNewUser: true
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: error.message
    });
  }
});

// POST /api/auth/login - Anonymous user login
router.post('/login', async (req, res) => {
  try {
    const { deviceId, fcmToken } = req.body;

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        message: 'Device ID is required'
      });
    }

    // Find user by device ID
    const user = await User.findOne({
      deviceId: deviceId,
      isActive: true,
      isDeleted: false
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found. Please register first.'
      });
    }

    // Update FCM token if provided
    if (fcmToken && fcmToken !== user.fcmToken) {
      user.fcmToken = fcmToken;
      await user.save();
    }

    // Update last active timestamp and online status
    user.lastActiveAt = new Date();
    user.isOnline = true;
    await user.save();

    // Generate token
    const token = generateAnonymousToken(user.anonymousId, user.deviceId);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: user.toJSON(),
        token: token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});

// POST /api/auth/guest - Create guest session
router.post('/guest', async (req, res) => {
  try {
    const { language = 'en' } = req.body;

    // Create guest user
    const userData = {
      deviceId: 'guest_' + require('crypto').randomBytes(8).toString('hex'),
      preferredLanguage: language,
      consentGiven: true,
      preferences: {
        notifications: false // Guests don't get notifications
      }
    };

    const user = await User.create(userData);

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
        user: user.toJSON(),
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

    // Find user in database
    let user = null;
    if (decoded.type !== 'guest') {
      user = await User.findOne({
        anonymousId: decoded.anonymousId,
        isActive: true,
        isDeleted: false
      });
    }

    res.status(200).json({
      success: true,
      message: 'Token is valid',
      data: {
        user: user ? user.toJSON() : null,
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

// GET /api/auth/me - Get current user profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    let user = null;
    if (req.user.type !== 'guest') {
      user = await User.findOne({
        anonymousId: req.user.anonymousId,
        isActive: true,
        isDeleted: false
      });
    }

    if (!user && req.user.type !== 'guest') {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update last active
    if (user) {
      user.lastActiveAt = new Date();
      await user.save();
    }

    res.status(200).json({
      success: true,
      data: {
        user: user ? user.toJSON() : null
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

// POST /api/auth/logout - User logout
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    let user = null;
    if (req.user.type !== 'guest') {
      user = await User.findOne({
        anonymousId: req.user.anonymousId,
        isActive: true,
        isDeleted: false
      });
    }

    // Mark user as offline
    if (user) {
      user.isOnline = false;
      user.lastActiveAt = new Date();
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during logout'
    });
  }
});

// DELETE /api/auth/account - Delete user account
router.delete('/account', authenticateToken, async (req, res) => {
  try {
    if (req.user.type === 'guest') {
      return res.status(400).json({
        success: false,
        message: 'Guest accounts cannot be deleted'
      });
    }

    const user = await User.findOne({
      anonymousId: req.user.anonymousId,
      isActive: true,
      isDeleted: false
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Soft delete user
    await user.softDelete();

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during account deletion'
    });
  }
});

// POST /api/auth/refresh - Refresh user token
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    let user = null;
    if (req.user.type !== 'guest') {
      user = await User.findOne({
        anonymousId: req.user.anonymousId,
        isActive: true,
        isDeleted: false
      });
    }

    if (!user && req.user.type !== 'guest') {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update last active timestamp
    if (user) {
      user.lastActiveAt = new Date();
      await user.save();
    }

    // Generate new token
    const token = generateAnonymousToken(
      req.user.anonymousId,
      req.user.deviceId
    );

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: token,
        user: user ? user.toJSON() : null
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during token refresh'
    });
  }
});

module.exports = router;