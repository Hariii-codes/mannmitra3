const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  validateAnonymousRegistration,
  generateAnonymousToken,
  verifyDevice,
  anonymousRateLimit
} = require('../middleware/auth');

// Rate limiting for auth endpoints
router.use(anonymousRateLimit(15 * 60 * 1000, 20)); // 20 requests per 15 minutes

// POST /api/auth/register - Anonymous user registration
router.post('/register', validateAnonymousRegistration, async (req, res) => {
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

    // Check if device already exists
    let user = await User.findOne({
      where: { deviceId }
    });

    if (user && user.isActive && !user.isDeleted) {
      // Return existing user token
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

    // Generate anonymous identity
    const anonymousId = User.generateAnonymousId();
    const displayName = User.generateDisplayName();
    const encryptionKey = User.generateEncryptionKey();

    // Create new anonymous user
    user = await User.create({
      anonymousId: anonymousId,
      displayName: displayName,
      deviceId: deviceId,
      preferredLanguage: preferredLanguage || 'en',
      ageGroup: ageGroup || null,
      region: region || null,
      encryptionKey: encryptionKey,
      fcmToken: fcmToken || null,
      consentGiven: consentGiven,
      termsAccepted: new Date(),
      privacyAccepted: new Date(),
      preferences: {
        notifications: preferences?.notifications ?? true,
        soundEnabled: preferences?.soundEnabled ?? true,
        darkMode: preferences?.darkMode ?? false,
        fontSize: preferences?.fontSize || 'medium'
      }
    });

    // Generate JWT token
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
      message: 'Server error during registration'
    });
  }
});

// POST /api/auth/login - Anonymous user login/recovery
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
      where: {
        deviceId: deviceId,
        isActive: true,
        isDeleted: false
      }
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

    // Update last active timestamp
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

// POST /api/auth/refresh - Refresh user token
router.post('/refresh', verifyDevice, async (req, res) => {
  try {
    const user = req.user;

    // Update last active timestamp
    user.lastActiveAt = new Date();
    await user.save();

    // Generate new token
    const token = generateAnonymousToken(user.anonymousId, user.deviceId);

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: token,
        user: user.toJSON()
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

// POST /api/auth/logout - User logout
router.post('/logout', verifyDevice, async (req, res) => {
  try {
    const user = req.user;

    // Mark user as offline
    user.isOnline = false;
    user.lastActiveAt = new Date();
    await user.save();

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

// POST /api/auth/guest - Create guest session (temporary)
router.post('/guest', async (req, res) => {
  try {
    const { language = 'en' } = req.body;

    // Generate temporary guest identity
    const anonymousId = User.generateAnonymousId();
    const displayName = User.generateDisplayName();
    const deviceId = 'guest_' + crypto.randomBytes(8).toString('hex');
    const encryptionKey = User.generateEncryptionKey();

    // Create guest user
    const user = await User.create({
      anonymousId: anonymousId,
      displayName: displayName,
      deviceId: deviceId,
      preferredLanguage: language,
      encryptionKey: encryptionKey,
      consentGiven: true,
      termsAccepted: new Date(),
      privacyAccepted: new Date(),
      preferences: {
        notifications: false, // Guests don't get notifications
        soundEnabled: true,
        darkMode: false,
        fontSize: 'medium'
      }
    });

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

// DELETE /api/auth/account - Delete user account (anonymization)
router.delete('/account', verifyDevice, async (req, res) => {
  try {
    const user = req.user;

    // Soft delete user (maintain data but remove personal identifiers)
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

    const user = await User.findOne({
      where: {
        anonymousId: decoded.anonymousId,
        isActive: true,
        isDeleted: false
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Token is valid',
      data: {
        user: user.toJSON(),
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
router.get('/me', verifyDevice, async (req, res) => {
  try {
    const user = req.user;

    // Update last active
    user.lastActiveAt = new Date();
    await user.save();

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

module.exports = router;