const express = require('express');
const router = express.Router();
const { authenticateAnonymous, authenticateUser } = require('../middleware/auth');
const AIService = require('../services/aiService');
const { translateText } = require('../services/translationService');
const pool = require('../config/database');

// POST /api/ai/analyze - Analyze message for self-harm intent
router.post('/analyze', authenticateUser, async (req, res) => {
    const { message, sourceLanguage = 'en' } = req.body; // Default to English
    const userId = req.user.id;

    if (!message) {
        return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    try {
        let messageToAnalyze = message;
        // If the source language is not English, translate it first.
        if (sourceLanguage !== 'en') {
            // This example explicitly translates from Hindi ('hi'), but you can adapt it.
            // For a robust multi-language system, you'd pass `sourceLanguage` directly.
            messageToAnalyze = await translateText(message, 'hi', 'en');
        }

        // 1. Analyze the message for sentiment and urgency
        const analysisResult = AIService.analyzeMessage(messageToAnalyze);

        // 2. Save the AI response to the database (saving the *original* message)
        try {
            const dbResult = await pool.query(
                'INSERT INTO ai_responses (user_id, sentiment_score, urgency, message_text) VALUES ($1, $2, $3, $4) RETURNING *',
                [userId, analysisResult.sentimentScore, analysisResult.urgency, message]
            );
            console.log('AI analysis saved to database:', dbResult.rows[0]);
        } catch (dbError) {
            console.error('Failed to save AI analysis to database:', dbError);
            // Continue without failing the request, but log the error.
        }

        // 3. Send the response back to the client
        res.status(200).json({
            success: true,
            data: analysisResult
        });

    } catch (error) {
        console.error('Error during message analysis:', error);
        // Fail-safe response
        res.status(500).json({
            success: false,
            message: 'Error processing your request.',
            data: {
                sentimentScore: 50,
                urgency: 'medium'
            }
        });
    }
});


// POST /api/ai/chat - AI chatbot endpoint
router.post('/chat', authenticateAnonymous, async (req, res) => {
  try {
    const { message, targetLanguage = 'en' } = req.body; // Default to English for reply

    // In a real application, you would integrate a more sophisticated AI model here
    // to generate a contextually relevant response based on the incoming 'message'.
    // For example, using a conversational AI model like a fine-tuned LLM.

    let aiResponse;

    // Placeholder for dynamic AI response generation
    // For now, we use a simple random response as a demonstration.
    const staticResponses = [
      "I'm here to listen. Can you tell me more about how you're feeling?",
      "Thank you for sharing that with me. It takes courage to open up.",
      "I understand you're going through a difficult time. You're not alone in this.",
      "Your feelings are valid. Let's talk about what might help you feel better."
    ];
    aiResponse = staticResponses[Math.floor(Math.random() * staticResponses.length)];

    // Multi-language extension:
    // If the targetLanguage is not English, you would use the translationService
    // to translate 'aiResponse' into the 'targetLanguage' before sending it back.
    // Example: if (targetLanguage !== 'en') {
    //   aiResponse = await translateText(aiResponse, 'en', targetLanguage);
    // }
    // This mechanism can be used to generate replies in the user's preferred language.

    res.status(200).json({
      success: true,
      data: {
        response: aiResponse,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error processing AI chat'
    });
  }
});

module.exports = router;