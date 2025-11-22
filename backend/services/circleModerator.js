const CrisisDetector = require('./crisisDetector');
const { AIService } = require('./aiService');
const { Circle, User, ChatMessage } = require('../models');

class CircleModerator {
  /**
   * Process a message in a circle for moderation and AI responses
   * @param {Object} message - Message object
   * @param {Object} circle - Circle object
   * @param {Object} io - Socket.io instance
   * @returns {Array} Array of AI responses to send
   */
  static async processMessage(message, circle, io) {
    const responses = [];

    try {
      // 1. Crisis Detection
      const crisisAnalysis = await CrisisDetector.analyzeMessage(message.content);

      if (crisisAnalysis.level !== 'none') {
        await this.handleCrisisMessage(message, circle, crisisAnalysis, io);
      }

      // 2. AI Moderator Response Logic
      const shouldRespond = await this.shouldAIRespond(message, circle, crisisAnalysis);

      if (shouldRespond) {
        const aiResponse = await this.generateModeratorResponse(message, circle, crisisAnalysis);
        if (aiResponse) {
          responses.push(aiResponse);
        }
      }

      // 3. Update Circle Metrics
      await this.updateCircleMetrics(circle, message, crisisAnalysis);

      return responses;

    } catch (error) {
      console.error('Error in circle moderation:', error);
      return [];
    }
  }

  /**
   * Handle crisis-level messages
   * @param {Object} message
   * @param {Object} circle
   * @param {Object} crisisAnalysis
   * @param {Object} io
   */
  static async handleCrisisMessage(message, circle, crisisAnalysis, io) {
    try {
      // Log the crisis event
      console.warn(`Crisis detected in circle ${circle.id}:`, {
        messageId: message.id,
        level: crisisAnalysis.level,
        phrases: crisisAnalysis.phrases,
        userId: message.senderId
      });

      // Update message with crisis flags
      await ChatMessage.update({
        moderationFlags: {
          crisisLevel: crisisAnalysis.level,
          crisisPhrases: crisisAnalysis.phrases,
          requiresIntervention: crisisAnalysis.requiresIntervention,
          flaggedAt: new Date().toISOString()
        }
      }, {
        where: { id: message.id }
      });

      // Update circle crisis metrics
      const currentStats = circle.stats || {};
      circle.stats = {
        ...currentStats,
        crisisInterventions: (currentStats.crisisInterventions || 0) + 1
      };
      await circle.save();

      // Send crisis event to user's room
      if (crisisAnalysis.level === 'high') {
        io.to(`user_${message.senderId}`).emit('crisis_detected', {
          messageId: message.id,
          level: crisisAnalysis.level,
          recommendations: crisisAnalysis.recommendations,
          resources: this.getCrisisResources(),
          timestamp: new Date().toISOString()
        });

        // Also send to circle room (but without sensitive details)
        io.to(`circle_${circle.id}`).emit('moderator_alert', {
          type: 'user_support',
          message: 'A member of our circle needs some extra support right now. Let\'s be especially kind and understanding.',
          timestamp: new Date().toISOString()
        });
      }

      // Notify moderators if enabled
      if (circle.moderationFlags?.requiresModerator) {
        io.emit('moderator_notification', {
          circleId: circle.id,
          crisisLevel: crisisAnalysis.level,
          userId: message.senderId,
          timestamp: new Date().toISOString()
        });
      }

    } catch (error) {
      console.error('Error handling crisis message:', error);
    }
  }

  /**
   * Determine if AI moderator should respond to this message
   * @param {Object} message
   * @param {Object} circle
   * @param {Object} crisisAnalysis
   * @returns {boolean}
   */
  static async shouldAIRespond(message, circle, crisisAnalysis) {
    // Don't respond to AI messages or system messages
    if (message.senderType === 'ai' || message.senderType === 'system') {
      return false;
    }

    // Always respond to crisis messages (unless already handled by crisis detection)
    if (crisisAnalysis.level === 'medium' && !crisisAnalysis.requiresIntervention) {
      return true;
    }

    // Don't respond if AI facilitator is disabled
    if (!circle.aiFacilitator?.isActive) {
      return false;
    }

    // Calculate response probability based on various factors
    let responseProbability = 0.1; // Base 10% chance

    // Higher probability for circles with fewer members
    const memberCount = circle.currentMembers || 0;
    if (memberCount <= 2) {
      responseProbability += 0.2; // +20%
    }

    // Higher probability if there hasn't been much activity
    const hoursSinceLastActivity = (Date.now() - new Date(circle.lastActivity)) / (1000 * 60 * 60);
    if (hoursSinceLastActivity > 2) {
      responseProbability += 0.3; // +30%
    }

    // Look for trigger phrases that suggest user needs support
    const supportTriggerPhrases = [
      'don\'t know what to do', 'feeling lost', 'need advice',
      'has anyone else', 'am i the only one', 'help me',
      'struggling with', 'can\'t cope', 'overwhelmed'
    ];

    const messageLower = message.content.toLowerCase();
    const hasTriggerPhrase = supportTriggerPhrases.some(phrase =>
      messageLower.includes(phrase)
    );

    if (hasTriggerPhrase) {
      responseProbability += 0.4; // +40%
    }

    // Check intervention threshold
    const threshold = circle.aiFacilitator.interventionThreshold || 0.7;
    return Math.random() < Math.max(responseProbability, threshold);
  }

  /**
   * Generate AI moderator response
   * @param {Object} message
   * @param {Object} circle
   * @param {Object} crisisAnalysis
   * @returns {Object|null} AI response object
   */
  static async generateModeratorResponse(message, circle, crisisAnalysis) {
    try {
      let prompt;
      let responseType = 'supportive';

      if (crisisAnalysis.level === 'medium') {
        // Crisis support response
        prompt = this.buildCrisisSupportPrompt(message.content, circle.type);
        responseType = 'crisis_support';
      } else {
        // General support response
        prompt = this.buildGeneralSupportPrompt(message.content, circle.type);
        responseType = 'general_support';
      }

      // Get AI response
      const aiResponse = await AIService.analyzeMessage(message.content);
      const responseText = this.formatAIResponse(aiResponse.responseText, responseType);

      // Create message object
      const moderatorMessage = {
        id: `ai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        content: responseText,
        senderId: null, // AI has no user ID
        senderType: 'ai',
        senderName: 'Mitra (Circle Guide)',
        timestamp: new Date(),
        messageType: 'text',
        isModerator: true,
        responseTo: message.id,
        metadata: {
          responseType,
          circleType: circle.type,
          triggerMessageId: message.id
        }
      };

      return moderatorMessage;

    } catch (error) {
      console.error('Error generating moderator response:', error);
      return null;
    }
  }

  /**
   * Build prompt for crisis support response
   * @param {string} userMessage
   * @param {string} circleType
   * @returns {string}
   */
  static buildCrisisSupportPrompt(userMessage, circleType) {
    return `You are a compassionate AI moderator in a mental health support circle. The circle type is "${circleType}". A member shared: "${userMessage}"

Provide a supportive response that:
1. Validates their feelings and shows empathy
2. Reminds them they're not alone
3. Offers gentle encouragement
4. Suggests practical coping strategies if appropriate
5. Maintains group support focus
6. Does not provide medical advice or diagnosis
7. Is warm, supportive, and hopeful

Keep your response to 2-3 sentences max. Be gentle and caring.`;
  }

  /**
   * Build prompt for general support response
   * @param {string} userMessage
   * @param {string} circleType
   * @returns {string}
   */
  static buildGeneralSupportPrompt(userMessage, circleType) {
    return `You are a supportive AI guide in a "${circleType}" mental health support circle. A member said: "${userMessage}"

Respond appropriately by:
1. Providing gentle support or encouragement
2. Asking a thoughtful follow-up question to encourage sharing
3. Validating feelings if they express emotions
4. Keeping the conversation flowing positively
5. Being concise (1-2 sentences)
6. Speaking in a warm, encouraging tone

Don't dominate the conversation - just gently guide and support.`;
  }

  /**
   * Format AI response appropriately
   * @param {string} aiText
   * @param {string} responseType
   * @returns {string}
   */
  static formatAIResponse(aiText, responseType) {
    // Clean up AI response
    let formatted = aiText
      .replace(/^["']|["']$/g, '') // Remove quotes
      .replace(/\n+/g, ' ') // Replace newlines with spaces
      .trim();

    // Add appropriate prefix if needed
    if (responseType === 'crisis_support' && !formatted.includes('thank you')) {
      formatted = `Thank you for sharing. ${formatted}`;
    }

    // Ensure appropriate length
    if (formatted.length > 300) {
      formatted = formatted.substring(0, 297) + '...';
    }

    return formatted;
  }

  /**
   * Update circle metrics based on message
   * @param {Object} circle
   * @param {Object} message
   * @param {Object} crisisAnalysis
   */
  static async updateCircleMetrics(circle, message, crisisAnalysis) {
    try {
      const currentMetrics = circle.healthMetrics || {};

      // Update activity metrics
      const newMetrics = {
        ...currentMetrics,
        engagementScore: Math.min((currentMetrics.engagementScore || 0) + 1, 100),
        toxicityScore: 0, // Would update with actual toxicity analysis
        supportScore: Math.min((currentMetrics.supportScore || 0) + 0.5, 100)
      };

      // Update crisis metrics if needed
      if (crisisAnalysis.level !== 'none') {
        newMetrics.crisisCount = (currentMetrics.crisisCount || 0) + 1;
      }

      circle.healthMetrics = newMetrics;
      circle.lastActivity = new Date();
      circle.totalMessages = (circle.totalMessages || 0) + 1;

      await circle.save();

    } catch (error) {
      console.error('Error updating circle metrics:', error);
    }
  }

  /**
   * Get crisis resources
   * @returns {Array}
   */
  static getCrisisResources() {
    return [
      {
        name: 'AASRA',
        phone: '91-22-27546669',
        availability: '24x7',
        type: 'helpline'
      },
      {
        name: 'Vandrevala Foundation',
        phone: '91-22-24444444',
        availability: '24x7',
        type: 'helpline'
      },
      {
        name: 'National Suicide Prevention Helpline',
        phone: '9152987821',
        availability: '24x7',
        type: 'helpline'
      },
      {
        name: 'SNEHI',
        phone: '91-22-24637428',
        availability: '24x7',
        type: 'helpline'
      }
    ];
  }

  /**
   * Get daily check-in message for circle
   * @param {Object} circle
   * @returns {string}
   */
  static async getDailyCheckin(circle) {
    const checkins = [
      "How is everyone feeling today? Feel free to share your thoughts.",
      "It's a new day. What's one small victory you can celebrate?",
      "Check-in time: What's on your mind today, friends?",
      "Remember to be kind to yourselves. How are you all doing?",
      "Daily check-in: Let's share one thing we're grateful for."
    ];

    return checkins[Math.floor(Math.random() * checkins.length)];
  }

  /**
   * Suggest group activity for circle
   * @param {Object} circle
   * @returns {Object} Activity suggestion
   */
  static async suggestGroupActivity(circle) {
    const activities = {
      'anxiety': [
        'Let\'s try a 2-minute breathing exercise together.',
        'Share one calming technique that works for you.',
        'What\'s one thing that helps you feel grounded?'
      ],
      'depression': [
        'Share one small thing that made you smile recently.',
        'Let\'s list three things we appreciate about ourselves.',
        'What\'s one gentle activity that brings you comfort?'
      ],
      'general': [
        'Let\'s share one positive thing from our day.',
        'What\'s a self-care practice you want to try this week?',
        'Share a song, quote, or image that inspires you.'
      ]
    };

    const circleActivities = activities[circle.type] || activities['general'];
    const activity = circleActivities[Math.floor(Math.random() * circleActivities.length)];

    return {
      type: 'group_activity',
      message: activity,
      timestamp: new Date()
    };
  }
}

module.exports = CircleModerator;