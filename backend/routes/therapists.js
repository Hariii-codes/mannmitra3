const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const { Therapist, TherapistBooking, User } = require('../models');
const { subscriptionMiddleware, checkTherapistBookingAccess } = require('../middleware/subscription');

// GET /api/therapists/available - Get available therapists
router.get('/available', async (req, res) => {
  try {
    const {
      specialization,
      languages,
      ageGroups,
      acceptsOnline = true,
      limit = 20
    } = req.query;

    const filters = {};

    if (specialization) {
      filters.specialization = specialization.split(',');
    }

    if (languages) {
      filters.languages = languages.split(',');
    }

    if (ageGroups) {
      filters.ageGroups = ageGroups.split(',');
    }

    filters.acceptsOnline = acceptsOnline === 'true';

    const therapists = await Therapist.getAvailableTherapists(filters);

    res.status(200).json({
      success: true,
      data: {
        therapists: therapists.slice(0, parseInt(limit)),
        total: therapists.length
      }
    });
  } catch (error) {
    console.error('Error fetching available therapists:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching therapists'
    });
  }
});

// GET /api/therapists/search - Search therapists
router.get('/search', async (req, res) => {
  try {
    const { q: query, limit = 20 } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const results = await Therapist.search(query, limit);

    res.status(200).json({
      success: true,
      data: {
        therapists: results,
        query
      }
    });
  } catch (error) {
    console.error('Error searching therapists:', error);
    res.status(500).json({
      success: false,
      message: 'Server error searching therapists'
    });
  }
});

// GET /api/therapists/:id - Get therapist details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const therapist = await Therapist.findByPk(id, {
      attributes: { exclude: ['email', 'phone', 'licenseNumber'] } // Exclude sensitive info
    });

    if (!therapist || !therapist.isActive || !therapist.isAvailable) {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found or unavailable'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        therapist
      }
    });
  } catch (error) {
    console.error('Error fetching therapist details:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching therapist details'
    });
  }
});

// GET /api/therapists/top-rated - Get top-rated therapists
router.get('/top-rated', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const topTherapists = await Therapist.getTopRated(parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        therapists: topTherapists
      }
    });
  } catch (error) {
    console.error('Error fetching top-rated therapists:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching top-rated therapists'
    });
  }
});

// POST /api/therapists/booking - Create therapist booking (with subscription check)
router.post('/booking', authenticateAnonymous, subscriptionMiddleware, async (req, res) => {
  try {
    const {
      therapistId,
      sessionDate,
      sessionTime,
      type = 'online',
      notes = null,
      duration = 50
    } = req.body;

    const user = req.user;

    // Validate required fields
    if (!therapistId || !sessionDate || !sessionTime) {
      return res.status(400).json({
        success: false,
        message: 'Therapist ID, session date, and time are required'
      });
    }

    // Check if therapist exists and is available
    const therapist = await Therapist.findByPk(therapistId);

    if (!therapist || !therapist.isActive || !therapist.isAvailable) {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found or unavailable'
      });
    }

    // Check if therapist accepts the session type
    if (type === 'online' && !therapist.acceptsOnline) {
      return res.status(400).json({
        success: false,
        message: 'Therapist does not accept online sessions'
      });
    }

    if (type === 'offline' && !therapist.acceptsOffline) {
      return res.status(400).json({
        success: false,
        message: 'Therapist does not accept offline sessions'
      });
    }

    // Check time slot availability
    const isTimeSlotAvailable = await TherapistBooking.checkTimeSlotAvailability(
      therapistId,
      sessionDate,
      sessionTime
    );

    if (!isTimeSlotAvailable) {
      return res.status(409).json({
        success: false,
        message: 'Time slot is already booked. Please choose a different time.'
      });
    }

    // Create booking
    const bookingData = {
      userId: user.id,
      therapistId,
      sessionDate,
      sessionTime,
      type,
      notes,
      duration,
      isAnonymous: true,
      paymentStatus: 'free_session', // First month is free
      sessionType: 'initial'
    };

    const booking = await TherapistBooking.createBooking(bookingData);

    // Update user's first therapist booking date if this is their first booking
    if (!user.subscriptionStart) {
      await user.update({
        subscriptionStart: new Date(),
        subscriptionStatus: 'active'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Therapist session booked successfully',
      data: {
        booking: {
          id: booking.id,
          sessionDate: booking.sessionDate,
          sessionTime: booking.sessionTime,
          type: booking.type,
          status: booking.status,
          meetingLink: booking.meetingLink
        },
        therapist: {
          id: therapist.id,
          name: therapist.name,
          specialization: therapist.specialization,
          languages: therapist.languages,
          sessionDuration: therapist.sessionDuration
        }
      }
    });
  } catch (error) {
    console.error('Error creating therapist booking:', error);
    res.status(500).json({
      success: false,
      message: 'Server error booking therapist session'
    });
  }
});

// GET /api/therapists/my-bookings - Get user's therapist bookings
router.get('/my-bookings', authenticateAnonymous, async (req, res) => {
  try {
    const user = req.user;
    const { status } = req.query;

    const bookings = await TherapistBooking.getUserBookings(user.id, status);

    res.status(200).json({
      success: true,
      data: {
        bookings
      }
    });
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching your bookings'
    });
  }
});

// POST /api/therapists/booking/:id/cancel - Cancel booking
router.post('/booking/:id/cancel', authenticateAnonymous, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user = req.user;

    const booking = await TherapistBooking.findOne({
      where: {
        id,
        userId: user.id,
        status: ['pending', 'confirmed']
      },
      include: [{
        association: 'therapist',
        attributes: ['name', 'sessionDuration']
      }]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or cannot be cancelled'
      });
    }

    await booking.cancel(reason, 'user');

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking: {
          id: booking.id,
          status: 'cancelled',
          cancelledAt: booking.cancelledAt
        }
      }
    });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({
      success: false,
      message: 'Server error cancelling booking'
    });
  }
});

// POST /api/therapists/booking/:id/reschedule - Reschedule booking
router.post('/booking/:id/reschedule', authenticateAnonymous, async (req, res) => {
  try {
    const { id } = req.params;
    const { newDate, newTime } = req.body;
    const user = req.user;

    if (!newDate || !newTime) {
      return res.status(400).json({
        success: false,
        message: 'New date and time are required'
      });
    }

    const booking = await TherapistBooking.findOne({
      where: {
        id,
        userId: user.id,
        status: ['pending', 'confirmed']
      }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or cannot be rescheduled'
      });
    }

    // Check if new time slot is available
    const isTimeSlotAvailable = await TherapistBooking.checkTimeSlotAvailability(
      booking.therapistId,
      newDate,
      newTime
    );

    if (!isTimeSlotAvailable) {
      return res.status(409).json({
        success: false,
        message: 'New time slot is already booked. Please choose a different time.'
      });
    }

    await booking.reschedule(newDate, newTime);

    res.status(200).json({
      success: true,
      message: 'Booking rescheduled successfully',
      data: {
        booking: {
          id: booking.id,
          sessionDate: booking.sessionDate,
          sessionTime: booking.sessionTime,
          status: 'pending' // Reset to pending for confirmation
        }
      }
    });
  } catch (error) {
    console.error('Error rescheduling booking:', error);
    res.status(500).json({
      success: false,
      message: 'Server error rescheduling booking'
    });
  }
});

module.exports = router;