const { User } = require('../models');

const subscriptionMiddleware = async (req, res, next) => {
  try {
    const user = req.user;

    // If no authenticated user, proceed (other middleware will handle auth)
    if (!user) {
      return next();
    }

    // Check if user has subscription information
    if (!user.subscriptionStart) {
      // User hasn't booked any therapist yet - they get first month free
      req.subscriptionStatus = 'active';
      req.isSubscriptionValid = true;
      req.subscriptionType = 'free_trial';
      return next();
    }

    const now = new Date();
    const subscriptionStart = new Date(user.subscriptionStart);

    // Check if 30 days have passed since first booking
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
    const thirtyDaysFromStart = new Date(subscriptionStart.getTime() + thirtyDaysInMs);

    if (now <= thirtyDaysFromStart) {
      // Still within free trial period
      req.subscriptionStatus = 'active';
      req.isSubscriptionValid = true;
      req.subscriptionType = 'free_trial';
      req.subscriptionExpiry = thirtyDaysFromStart;

      // Update user status if needed
      if (user.subscriptionStatus !== 'active') {
        await user.update({ subscriptionStatus: 'active' });
      }
    } else {
      // Free trial has expired
      req.subscriptionStatus = 'expired';
      req.isSubscriptionValid = false;
      req.subscriptionType = 'expired';

      // Update user status if needed
      if (user.subscriptionStatus !== 'expired') {
        await user.update({ subscriptionStatus: 'expired' });
      }
    }

    next();
  } catch (error) {
    console.error('Subscription middleware error:', error);
    // In case of error, allow access to avoid blocking the system
    req.subscriptionStatus = 'active';
    req.isSubscriptionValid = true;
    req.subscriptionType = 'free_trial';
    next();
  }
};

const checkTherapistBookingAccess = (req, res, next) => {
  // This middleware specifically checks therapist booking access
  const user = req.user;

  // Always allow during free trial (first 30 days from first booking)
  if (user?.subscriptionStatus === 'active') {
    return next();
  }

  // If subscription is expired, block therapist bookings
  if (user?.subscriptionStatus === 'expired') {
    return res.status(403).json({
      success: false,
      message: 'Your free trial period has expired',
      error: 'SUBSCRIPTION_EXPIRED',
      data: {
        trialExpired: true,
        subscriptionRequired: true,
        message: 'Please subscribe to continue booking therapist sessions'
      }
    });
  }

  // If no subscription info, allow first booking
  next();
};

const getSubscriptionInfo = async (userId) => {
  try {
    const user = await User.findByPk(userId);

    if (!user) {
      return {
        status: 'no_user',
        isValid: false,
        type: 'unknown'
      };
    }

    if (!user.subscriptionStart) {
      return {
        status: 'not_started',
        isValid: true,
        type: 'free_trial',
        daysRemaining: 30
      };
    }

    const now = new Date();
    const subscriptionStart = new Date(user.subscriptionStart);
    const thirtyDaysFromStart = new Date(subscriptionStart.getTime() + 30 * 24 * 60 * 60 * 1000);

    if (now <= thirtyDaysFromStart) {
      const daysRemaining = Math.ceil((thirtyDaysFromStart - now) / (24 * 60 * 60 * 1000));

      return {
        status: 'active',
        isValid: true,
        type: 'free_trial',
        daysRemaining,
        startDate: subscriptionStart,
        expiryDate: thirtyDaysFromStart
      };
    } else {
      const daysExpired = Math.ceil((now - thirtyDaysFromStart) / (24 * 60 * 60 * 1000));

      return {
        status: 'expired',
        isValid: false,
        type: 'expired',
        daysExpired,
        startDate: subscriptionStart,
        expiryDate: thirtyDaysFromStart
      };
    }
  } catch (error) {
    console.error('Error getting subscription info:', error);
    return {
      status: 'error',
      isValid: false,
      type: 'unknown'
    };
  }
};

module.exports = {
  subscriptionMiddleware,
  checkTherapistBookingAccess,
  getSubscriptionInfo
};