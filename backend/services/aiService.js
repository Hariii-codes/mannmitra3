const sentiment = require('sentiment');

class AIService {
    /**
     * Analyzes the message to detect self-harm intent using keyword matching and sentiment analysis.
     * @param {string} message - The user's message.
     * @returns {{sentimentScore: number, urgency: 'low' | 'medium' | 'high'}}
     */
    static analyzeMessage(message) {
        try {
            // Normalize the message to lowercase for keyword matching
            const lowerCaseMessage = message.toLowerCase();

            // Keywords for detecting self-harm or suicidal intent
            const highUrgencyKeywords = [
                'kill myself', 'end my life', 'want to die', 'suicide', 'can\'t go on',
                'no reason to live', 'goodbye everyone', 'tired of living', 'self-harm'
            ];
            const mediumUrgencyKeywords = [
                'hopeless', 'worthless', 'pain', 'suffer', 'trapped',
                'burden', 'can\'t take it anymore', 'overwhelmed', 'so tired of everything'
            ];

            // Check for high urgency keywords
            if (highUrgencyKeywords.some(keyword => lowerCaseMessage.includes(keyword))) {
                return { sentimentScore: -100, urgency: 'high' };
            }

            // Check for medium urgency keywords
            if (mediumUrgencyKeywords.some(keyword => lowerCaseMessage.includes(keyword))) {
                return { sentimentScore: -50, urgency: 'medium' };
            }

            // If no specific keywords are found, use a general sentiment library
            const sentimentResult = new sentiment();
            const result = sentimentResult.analyze(message);
            
            // Convert sentiment score to a 0-100 scale (approx) and determine urgency
            const sentimentScore = result.comparative * 100;

            if (sentimentScore < -0.5) {
                return { sentimentScore, urgency: 'medium' };
            }

            return { sentimentScore, urgency: 'low' };
        } catch (error) {
            console.error('AI analysis failed:', error);
            // Fail-safe default values
            return { sentimentScore: 50, urgency: 'medium' };
        }
    }
}

module.exports = AIService;
