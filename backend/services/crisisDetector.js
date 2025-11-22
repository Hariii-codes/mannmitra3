const AIService = require('./aiService');

// Crisis phrase detection
const CRISIS_PHRASES = {
  HIGH_RISK: [
    'want to die', 'kill myself', 'end my life', 'suicide', 'commit suicide',
    'want to end it', 'better off dead', 'no reason to live', 'give up',
    'can\'t go on', 'want to disappear', 'hurt myself', 'self harm',
    'no way out', 'final solution', 'say goodbye', 'ready to die'
  ],
  MEDIUM_RISK: [
    'hopeless', 'worthless', 'burden', 'no purpose', 'empty inside',
    'can\'t take it anymore', 'overwhelmed', 'breaking point', 'falling apart',
    'no escape', 'trapped', 'desperate', 'losing hope', 'giving up',
    'too much pain', 'can\'t handle this', 'at my limit'
  ]
};

class CrisisDetector {
  /**
   * Check message for crisis indicators
   * @param {string} message - Message content to analyze
   * @returns {Object} Crisis assessment with level and recommendations
   */
  static async analyzeMessage(message) {
    if (!message || typeof message !== 'string') {
      return { level: 'none', confidence: 0, phrases: [], recommendations: [] };
    }

    const lowerMessage = message.toLowerCase();
    let detectedLevel = 'none';
    let detectedPhrases = [];
    let confidence = 0;

    // Check for high-risk phrases
    for (const phrase of CRISIS_PHRASES.HIGH_RISK) {
      if (lowerMessage.includes(phrase)) {
        detectedLevel = 'high';
        detectedPhrases.push(phrase);
        confidence = Math.max(confidence, 0.9);
      }
    }

    // Check for medium-risk phrases if not high-risk
    if (detectedLevel === 'none') {
      for (const phrase of CRISIS_PHRASES.MEDIUM_RISK) {
        if (lowerMessage.includes(phrase)) {
          detectedLevel = 'medium';
          detectedPhrases.push(phrase);
          confidence = Math.max(confidence, 0.7);
        }
      }
    }

    // Use AI for additional analysis if no keywords detected
    if (detectedLevel === 'none') {
      try {
        const aiAnalysis = await this.analyzeWithAI(message);
        if (aiAnalysis.crisisIndicators) {
          detectedLevel = aiAnalysis.level || 'low';
          confidence = aiAnalysis.confidence || 0.5;
        }
      } catch (error) {
        console.error('AI crisis analysis failed:', error);
      }
    }

    const recommendations = this.getRecommendations(detectedLevel, confidence);

    return {
      level: detectedLevel,
      confidence,
      phrases: detectedPhrases,
      recommendations,
      timestamp: new Date().toISOString(),
      requiresIntervention: detectedLevel === 'high' || (detectedLevel === 'medium' && confidence > 0.8)
    };
  }

  /**
   * Use AI to analyze message for subtle crisis indicators
   * @param {string} message
   * @returns {Object} AI analysis results
   */
  static async analyzeWithAI(message) {
    try {
      // Check if AIService is available
      if (!AIService || typeof AIService.analyzeMessage !== 'function') {
        console.warn('AIService not available for crisis detection, using fallback');
        return { crisisIndicators: false, level: 'none', confidence: 0.9 };
      }

      const response = await AIService.analyzeMessage(message);

      // Use sentiment score and urgency from AIService
      if (response.urgency === 'high') {
        return { crisisIndicators: true, level: 'high', confidence: 0.9 };
      } else if (response.urgency === 'medium') {
        return { crisisIndicators: true, level: 'medium', confidence: 0.7 };
      } else if (response.sentimentScore < -30) { // Very negative sentiment
        return { crisisIndicators: true, level: 'medium', confidence: 0.6 };
      }

      return { crisisIndicators: false, level: 'none', confidence: 0.9 };

    } catch (error) {
      console.error('AI crisis detection error:', error);
      return { crisisIndicators: false, level: 'none', confidence: 0.9 };
    }
  }

  /**
   * Get recommendations based on crisis level
   * @param {string} level
   * @param {number} confidence
   * @returns {Array} Array of recommendations
   */
  static getRecommendations(level, confidence) {
    const recommendations = [];

    switch (level) {
      case 'high':
        recommendations.push({
          priority: 'immediate',
          action: 'show_crisis_modal',
          message: 'This person needs immediate professional help',
          resources: [
            'AASRA: 91-22-27546669 (24x7)',
            'Vandrevala Foundation: 91-22-24444444',
            'National Suicide Prevention Helpline: 9152987821'
          ]
        });
        recommendations.push({
          priority: 'immediate',
          action: 'notify_moderator',
          message: 'Alert human moderator immediately'
        });
        break;

      case 'medium':
        recommendations.push({
          priority: 'high',
          action: 'ai_supportive_response',
          message: 'Provide supportive, empathetic response'
        });
        recommendations.push({
          priority: 'medium',
          action: 'suggest_resources',
          message: 'Gently suggest mental health resources'
        });
        if (confidence > 0.8) {
          recommendations.push({
            priority: 'high',
            action: 'notify_moderator',
            message: 'Flag for moderator review'
          });
        }
        break;

      case 'low':
        recommendations.push({
          priority: 'low',
          action: 'monitor',
          message: 'Continue monitoring conversation'
        });
        break;

      case 'none':
        recommendations.push({
          priority: 'none',
          action: 'normal_flow',
          message: 'No immediate intervention needed'
        });
        break;
    }

    return recommendations;
  }

  /**
   * Check if message requires immediate crisis intervention
   * @param {Object} crisisAnalysis
   * @returns {boolean}
   */
  static requiresImmediateIntervention(crisisAnalysis) {
    return crisisAnalysis.level === 'high' ||
           (crisisAnalysis.level === 'medium' && crisisAnalysis.confidence > 0.8);
  }

  /**
   * Generate supportive AI response for medium-risk situations
   * @param {string} originalMessage
   * @returns {string} Supportive response
   */
  static generateSupportiveResponse(originalMessage) {
    const responses = [
      "It sounds like you're going through a really difficult time. Your feelings are completely valid, and it's brave of you to share this.",
      "Thank you for opening up about what you're experiencing. You don't have to face this alone - we're here to support you.",
      "I can hear how much pain you're in right now. What you're feeling is understandable, and there is help available.",
      "It takes courage to reach out when you're struggling. You deserve support, and there are people who want to help you through this.",
      "What you're sharing sounds incredibly challenging. Please know that your life has value, and there are resources available to help you."
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  }
}

module.exports = CrisisDetector;