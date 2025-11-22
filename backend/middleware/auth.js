const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Anonymous authentication middleware
const authenticateAnonymous = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user by anonymous ID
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
        message: 'Invalid token. User not found.'
      });
    }

    // Update last active timestamp
    user.lastActiveAt = new Date();
    await user.save();

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired.'
      });
    }

    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication.'
    });
  }
};

// Circle member verification middleware
const verifyCircleMember = async (req, res, next) => {
  try {
    const { circleId } = req.params;
    const Circle = require('../models/Circle');

    const circle = await Circle.findOne({
      _id: circleId,
      'members.user': req.user._id,
      isActive: true,
      isDeleted: { $ne: true }
    });

    if (!circle) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Not a member of this circle.'
      });
    }

    req.circle = circle;
    req.userRole = circle.members.find(m => m.user.toString() === req.user._id.toString()).role;
    next();
  } catch (error) {
    console.error('Circle verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during circle verification.'
    });
  }
};

// Chat participant verification middleware
const verifyChatParticipant = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const Chat = require('../models/Chat');

    const chat = await Chat.findOne({
      _id: chatId,
      'participants.user': req.user._id,
      isActive: true,
      isDeleted: { $ne: true }
    });

    if (!chat) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Not a participant in this chat.'
      });
    }

    req.chat = chat;
    next();
  } catch (error) {
    console.error('Chat verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during chat verification.'
    });
  }
};

// Optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findOne({
      where: {
        anonymousId: decoded.anonymousId,
        isActive: true,
        isDeleted: false
      }
    });

    if (user) {
      req.user = user;
      user.lastActiveAt = new Date();
      await user.save();
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    // Don't fail the request, just continue without user
    req.user = null;
    next();
  }
};

// Device verification middleware
const verifyDevice = async (req, res, next) => {
  try {
    const deviceId = req.header('X-Device-ID');

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        message: 'Device ID is required.'
      });
    }

    // Check if device exists and is not blocked
    const user = await User.findOne({
      where: {
        deviceId: deviceId,
        isActive: true,
        isDeleted: false
      }
    });

    if (!user) {
      return res.status(403).json({
        success: false,
        message: 'Device not recognized or blocked.'
      });
    }

    req.deviceId = deviceId;
    req.user = user;
    next();
  } catch (error) {
    console.error('Device verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during device verification.'
    });
  }
};

// Rate limiting middleware for anonymous users
const anonymousRateLimit = (windowMs = 15 * 60 * 1000, max = 100) => {
  const rateLimit = require('express-rate-limit');

  return rateLimit({
    windowMs: windowMs,
    max: max,
    message: {
      success: false,
      message: 'Too many requests. Please try again later.'
    },
    keyGenerator: (req) => {
      // Use device ID for rate limiting anonymous users
      return req.deviceId || req.ip;
    },
    skip: (req) => {
      // Skip rate limiting for authenticated users
      return req.user !== null;
    }
  });
};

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

// Validate required fields for anonymous registration
const validateAnonymousRegistration = (req, res, next) => {
  const { consentGiven, preferredLanguage, ageGroup } = req.body;

  const errors = [];

  if (!consentGiven || consentGiven !== true) {
    errors.push('Consent is required for registration');
  }

  if (!preferredLanguage || !['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'ur', 'or', 'as'].includes(preferredLanguage)) {
    errors.push('Valid preferred language is required');
  }

  if (ageGroup && !['13-17', '18-24', '25-34', '35-44', '45-54', '55+'].includes(ageGroup)) {
    errors.push('Valid age group is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors
    });
  }

  next();
};

// Check if user is at risk (for crisis intervention)
const checkRiskStatus = async (req, res, next) => {
  try {
    if (!req.user) {
      return next();
    }

    // Check if user has recent crisis flags
    const recentCrisis = req.user.crisisFlags.lastCrisisAlert &&
      (Date.now() - req.user.crisisFlags.lastCrisisAlert.getTime() < 24 * 60 * 60 * 1000); // Last 24 hours

    if (req.user.crisisFlags.isAtRisk && recentCrisis) {
      req.userAtRisk = true;
      req.needsImmediateSupport = req.user.crisisFlags.escalationCount > 2;
    } else {
      req.userAtRisk = false;
      req.needsImmediateSupport = false;
    }

    next();
  } catch (error) {
    console.error('Risk status check error:', error);
    next(); // Continue even if risk check fails
  }
};

// Crisis mode middleware
const crisisMode = (req, res, next) => {
  try {
    if (req.userAtRisk || req.needsImmediateSupport) {
      // Add crisis headers
      res.setHeader('X-Crisis-Mode', 'true');
      res.setHeader('X-Needs-Support', req.needsImmediateSupport ? 'true' : 'false');
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  authenticateAnonymous,
  optionalAuth,
  verifyDevice,
  anonymousRateLimit,
  generateAnonymousToken,
  validateAnonymousRegistration,
  checkRiskStatus,
  crisisMode
};