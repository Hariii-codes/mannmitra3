const { Op } = require('sequelize');
const { Circle, User, CircleMember } = require('../models');

class CircleMatcher {
  /**
   * Find or create suitable circles for a user based on their profile
   * @param {Object} user - User object with profile data
   * @param {Array} userTags - Tags from Phase 1 questionnaire
   * @returns {Array} Array of recommended circles
   */
  static async findCirclesForUser(user, userTags = []) {
    try {
      // Get user's current circles
      const existingMemberships = await CircleMember.findAll({
        where: { UserId: user.id },
        attributes: ['CircleId']
      });

      const existingCircleIds = existingMemberships.map(m => m.CircleId);

      // Find potential circles based on matching criteria
      const potentialCircles = await Circle.findAll({
        where: {
          id: { [Op.notIn]: existingCircleIds },
          status: 'active',
          currentMembers: { [Op.lt]: 5 }, // Don't exceed max members
          isActive: true,
          isDeleted: false
        },
        include: [{
          model: User,
          as: 'members',
          through: { attributes: ['joinedAt', 'role'] },
          where: { isActive: true, isDeleted: false },
          required: false
        }],
        order: [['lastActivity', 'DESC']],
        limit: 10
      });

      // Score and rank circles
      const scoredCircles = potentialCircles.map(circle => {
        const score = this.calculateMatchScore(circle, user, userTags);
        return { circle, score };
      });

      // Sort by score (highest first) and return top 3
      scoredCircles.sort((a, b) => b.score - a.score);
      return scoredCircles.slice(0, 3).map(item => item.circle);

    } catch (error) {
      console.error('Error finding circles for user:', error);
      return [];
    }
  }

  /**
   * Calculate match score between user and circle
   * @param {Object} circle - Circle object with members
   * @param {Object} user - User object
   * @param {Array} userTags - User's tags from questionnaire
   * @returns {number} Match score (0-100)
   */
  static calculateMatchScore(circle, user, userTags) {
    let score = 0;

    // Base score for active circles
    score += 20;

    // Score based on member count (prefer circles with 2-4 members)
    const memberCount = circle.members?.length || 0;
    if (memberCount >= 2 && memberCount <= 4) {
      score += 15;
    } else if (memberCount === 1) {
      score += 10; // Still good, but room for more
    }

    // Score based on recent activity
    const hoursSinceActivity = (Date.now() - new Date(circle.lastActivity)) / (1000 * 60 * 60);
    if (hoursSinceActivity < 24) {
      score += 10;
    } else if (hoursSinceActivity < 72) {
      score += 5;
    }

    // Score based on circle type matching user needs
    const circleTypeScore = this.getTypeMatchScore(circle.type, userTags);
    score += circleTypeScore;

    // Score based on language match
    if (circle.settings?.language === user.preferredLanguage) {
      score += 10;
    }

    // Score based on age group compatibility
    if (this.isAgeGroupCompatible(circle.settings?.ageRestriction, user.ageGroup)) {
      score += 10;
    }

    // Bonus for circles with AI facilitator enabled
    if (circle.aiFacilitator?.isActive) {
      score += 5;
    }

    return Math.min(score, 100); // Cap at 100
  }

  /**
   * Calculate how well circle type matches user tags
   * @param {string} circleType - Circle type
   * @param {Array} userTags - User's tags
   * @returns {number} Score contribution
   */
  static getTypeMatchScore(circleType, userTags) {
    const typeTagMapping = {
      'anxiety': ['anxiety', 'stress', 'worry', 'panic'],
      'depression': ['depression', 'sadness', 'low mood', 'hopelessness'],
      'relationships': ['relationships', 'family', 'friends', 'breakup', 'loneliness'],
      'grief': ['grief', 'loss', 'death', 'bereavement'],
      'stress': ['stress', 'overwhelmed', 'burnout', 'pressure'],
      'self-esteem': ['self-esteem', 'confidence', 'self-worth', 'body image'],
      'lgbtq+': ['lgbtq+', 'identity', 'sexuality', 'gender'],
      'students': ['student', 'academic', 'exam', 'study stress', 'college'],
      'professionals': ['work', 'career', 'professional', 'job stress'],
      'general': [] // General circles match everything equally
    };

    const matchingTags = typeTagMapping[circleType] || [];

    if (matchingTags.length === 0) {
      return 10; // General circles get base score
    }

    const tagMatches = userTags.filter(tag =>
      matchingTags.some(matchTag =>
        tag.toLowerCase().includes(matchTag.toLowerCase()) ||
        matchTag.toLowerCase().includes(tag.toLowerCase())
      )
    );

    return Math.min(tagMatches.length * 8, 25); // Max 25 points for type matching
  }

  /**
   * Check if user's age group is compatible with circle restrictions
   * @param {string} ageRestriction - Circle's age restriction
   * @param {string} userAgeGroup - User's age group
   * @returns {boolean}
   */
  static isAgeGroupCompatible(ageRestriction, userAgeGroup) {
    if (!ageRestriction || ageRestriction === 'all') {
      return true;
    }

    // Simple compatibility check
    const ageGroups = ['13-17', '18-24', '25-34', '35-44', '45-54', '55+'];
    const userIndex = ageGroups.indexOf(userAgeGroup);

    if (userIndex === -1) return true; // Unknown age group, allow

    // Allow same age group and adjacent ones
    const allowedRanges = ageRestriction.split(',').map(r => r.trim());
    return allowedRanges.some(range => {
      if (range === 'all') return true;
      const rangeIndex = ageGroups.indexOf(range);
      if (rangeIndex === -1) return false;
      return Math.abs(userIndex - rangeIndex) <= 1; // Adjacent age groups
    });
  }

  /**
   * Create a new circle for user
   * @param {Object} user - User object
   * @param {Array} userTags - User's tags
   * @param {Object} options - Additional options
   * @returns {Object} Created circle
   */
  static async createCircleForUser(user, userTags = [], options = {}) {
    try {
      // Determine circle type based on user's primary concern
      const circleType = this.determineCircleType(userTags);

      const circleData = {
        name: this.generateCircleName(circleType),
        description: this.generateCircleDescription(circleType, userTags),
        type: circleType,
        status: 'active',
        currentMembers: 1,
        maxMembers: 5,
        settings: {
          isPrivate: false,
          requireApproval: false,
          allowGuests: false,
          autoModerate: true,
          language: user.preferredLanguage || 'en',
          ageRestriction: 'all'
        },
        matchingCriteria: {
          tags: userTags.slice(0, 5), // Keep top 5 tags
          languages: [user.preferredLanguage || 'en'],
          ageGroups: user.ageGroup ? [user.ageGroup] : [],
          severityLevels: []
        },
        healthMetrics: {
          engagementScore: 0,
          toxicityScore: 0,
          supportScore: 0
        },
        aiFacilitator: {
          isActive: true,
          personality: 'supportive',
          interventionThreshold: 0.7
        },
        moderationFlags: {
          requiresModerator: false,
          autoEscalate: true,
          blockedWords: [],
          lastModerationAction: null
        },
        stats: {
          totalSessions: 0,
          averageSessionDuration: 0,
          memberSatisfaction: 0,
          crisisInterventions: 0
        },
        lastActivity: new Date(),
        totalMessages: 0,
        weeklyActivity: [],
        isActive: true,
        isDeleted: false
      };

      const circle = await Circle.create(circleData);

      // Add user as facilitator of the new circle
      await CircleMember.create({
        CircleId: circle.id,
        UserId: user.id,
        role: 'facilitator',
        joinedAt: new Date(),
        isOnline: true,
        lastSeenAt: new Date()
      });

      return circle;

    } catch (error) {
      console.error('Error creating circle for user:', error);
      throw error;
    }
  }

  /**
   * Determine appropriate circle type based on user tags
   * @param {Array} userTags - User's tags
   * @returns {string} Circle type
   */
  static determineCircleType(userTags) {
    const typeMapping = {
      'anxiety': 'anxiety',
      'stress': 'stress',
      'depression': 'depression',
      'sadness': 'depression',
      'relationship': 'relationships',
      'loneliness': 'relationships',
      'grief': 'grief',
      'loss': 'grief',
      'lgbtq': 'lgbtq+',
      'student': 'students',
      'exam': 'students',
      'study': 'students',
      'work': 'professionals',
      'career': 'professionals',
      'job': 'professionals'
    };

    // Find best match based on tags
    for (const tag of userTags) {
      for (const [keyword, type] of Object.entries(typeMapping)) {
        if (tag.toLowerCase().includes(keyword)) {
          return type;
        }
      }
    }

    return 'general'; // Default to general if no specific match
  }

  /**
   * Generate a friendly circle name
   * @param {string} type - Circle type
   * @returns {string} Circle name
   */
  static generateCircleName(type) {
    const adjectives = ['Peaceful', 'Supportive', 'Understanding', 'Caring', 'Empathetic', 'Warm', 'Safe', 'Trusted'];
    const nounMap = {
      'anxiety': ['Calm', 'Peace', 'Serenity'],
      'depression': ['Hope', 'Light', 'Recovery'],
      'relationships': ['Connection', 'Friendship', 'Trust'],
      'stress': ['Balance', 'Relaxation', 'Ease'],
      'grief': ['Healing', 'Comfort', 'Support'],
      'lgbtq+': ['Pride', 'Community', 'Acceptance'],
      'students': ['Growth', 'Learning', 'Success'],
      'professionals': ['Balance', 'Wellness', 'Career'],
      'general': ['Wellness', 'Support', 'Community']
    };

    const nouns = nounMap[type] || nounMap['general'];
    const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];

    return `${adjective} ${noun} Circle`;
  }

  /**
   * Generate circle description
   * @param {string} type - Circle type
   * @param {Array} userTags - User tags
   * @returns {string} Circle description
   */
  static generateCircleDescription(type, userTags) {
    const descriptions = {
      'anxiety': 'A safe space to share experiences with anxiety and find coping strategies together.',
      'depression': 'Support for those experiencing depression, offering hope and understanding.',
      'relationships': 'Discuss relationship challenges and receive support from others who understand.',
      'grief': 'A compassionate space for those navigating loss and grief.',
      'stress': 'Share stress management techniques and support each other through challenging times.',
      'lgbtq+': 'An affirming community for LGBTQ+ individuals to share experiences and find support.',
      'students': 'Connect with fellow students facing academic pressures and life challenges.',
      'professionals': 'A supportive community for professionals dealing with work-life balance and career stress.',
      'general': 'A welcoming space for general mental health support and meaningful connections.'
    };

    return descriptions[type] || descriptions['general'];
  }
}

module.exports = CircleMatcher;