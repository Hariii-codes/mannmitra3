const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const { HotlineContact, Therapist, TherapistBooking } = require('../models');

// GET /api/hotlines - Get crisis and support resources
router.get('/', async (req, res) => {
  try {
    const { type = 'all', country = 'India', city = null } = req.query;

    let crisisContacts = [];
    let therapyServices = [];
    let supportServices = [];

    if (type === 'all' || type === 'crisis') {
      crisisContacts = await HotlineContact.getActiveCrisisHotlines();
    }

    if (type === 'all' || type === 'therapy') {
      therapyServices = await HotlineContact.getTherapyServices();
    }

    if (type === 'all' || type === 'support') {
      supportServices = await HotlineContact.getSupportServices();
    }

    // If location specified, filter results
    if (city || country) {
      const locationContacts = await HotlineContact.getByLocation(country, city);

      // Merge location-specific results
      const allContacts = [...crisisContacts, ...therapyServices, ...supportServices];
      const existingIds = allContacts.map(c => c.id);
      const locationFiltered = locationContacts.filter(c => !existingIds.includes(c.id));

      // Re-sort combined results
      const combined = [...allContacts, ...locationFiltered];
      combined.sort((a, b) => {
        // Prioritize verified contacts
        if (a.isVerified !== b.isVerified) {
          return b.isVerified - a.isVerified;
        }
        return b.rating - a.rating;
      });

      return res.status(200).json({
        success: true,
        data: {
          contacts: combined,
          location: { country, city }
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        crisis: crisisContacts,
        therapy: therapyServices,
        support: supportServices
      }
    });
  } catch (error) {
    console.error('Error fetching hotlines:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching resources'
    });
  }
});

// GET /api/hotlines/search - Search helpline resources
router.get('/search', async (req, res) => {
  try {
    const { q: query, limit = 20 } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const results = await HotlineContact.search(query, limit);

    res.status(200).json({
      success: true,
      data: {
        results,
        query
      }
    });
  } catch (error) {
    console.error('Error searching hotlines:', error);
    res.status(500).json({
      success: false,
      message: 'Server error searching resources'
    });
  }
});

// GET /api/hotlines/emergency - Get emergency resources
router.get('/emergency', async (req, res) => {
  try {
    // Predefined emergency contacts for India
    const emergencyContacts = [
      {
        id: 'emergency-1',
        name: 'National Emergency Services',
        type: 'emergency',
        phone: '112',
        description: 'All India Emergency Response (Police, Ambulance, Fire)',
        availability: '24/7',
        is247: true,
        languages: ['en', 'hi'],
        country: 'India',
        isActive: true,
        isVerified: true
      },
      {
        id: 'emergency-2',
        name: 'AASRA Suicide Prevention Helpline',
        type: 'crisis',
        phone: '91-22-27546669',
        description: '24/7 Suicide prevention and crisis intervention',
        availability: '24/7',
        is247: true,
        languages: ['en', 'hi', 'marathi', 'gujarati'],
        country: 'India',
        isActive: true,
        isVerified: true
      },
      {
        id: 'emergency-3',
        name: 'Vandrevala Foundation',
        type: 'crisis',
        phone: '91-22-24444444',
        description: '24/7 Mental health and crisis support',
        availability: '24/7',
        is247: true,
        languages: ['en', 'hi', 'marathi', 'gujarati'],
        country: 'India',
        isActive: true,
        isVerified: true
      },
      {
        id: 'emergency-4',
        name: 'SNEHI Suicide Prevention Helpline',
        type: 'crisis',
        phone: '91-22-24637428',
        description: '24/7 Suicide prevention and emotional support',
        availability: '24/7',
        is247: true,
        languages: ['en', 'hi'],
        country: 'India',
        isActive: true,
        isVerified: true
      }
    ];

    res.status(200).json({
      success: true,
      data: {
        contacts: emergencyContacts,
        message: 'If you or someone you know is in immediate danger, please call emergency services or visit the nearest hospital.'
      }
    });
  } catch (error) {
    console.error('Error fetching emergency contacts:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching emergency contacts'
    });
  }
});

module.exports = router;