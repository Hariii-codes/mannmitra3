const express = require('express');
const router = express.Router();
const { authenticateAnonymous } = require('../middleware/auth');
const AIService = require('../services/aiService');
const { translateText } = require('../services/translationService');
const pool = require('../config/database');
const CrisisDetector = require('../services/crisisDetector');
const { checkRiskLevel } = require('../utils/riskDetection');
const { sendTelegramSOS } = require('../utils/telegramSOS');
const Anthropic = require('@anthropic-ai/sdk');

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

// POST /api/ai/analyze - Analyze message for self-harm intent
router.post('/analyze', authenticateAnonymous, async (req, res) => {
    const { message, sourceLanguage = 'en' } = req.body; // Default to English
    const userId = req.user.anonymousId;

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

// POST /api/ai/voice-chat - Voice chat endpoint with Claude SDK streaming
router.post('/voice-chat', async (req, res) => {
  try {
    const { message, targetLanguage = 'en', stream = true } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    // Check for high-risk suicide phrases first
    console.log('🔍 Checking risk level for message:', message.toLowerCase());
    const riskLevel = checkRiskLevel(message);
    console.log('🚨 Risk level detected:', riskLevel);
    if (riskLevel === "high") {
      console.log('🚨🚨 HIGH-RISK PHRASE DETECTED - TRIGGERING SOS RESPONSE');

      // Send SOS alert via Telegram
      console.log('📱 Sending SOS alert to NGO...');
      const sosResult = await sendTelegramSOS(message);

      // High-risk phrase detected - return specific response with SOS notification
      const emergencyResponse = "You require real human therapist support. I understand you need professional help, and I'm connecting you with qualified mental health professionals right now.";

      if (stream) {
        // Set headers for Server-Sent Events (SSE) for emergency response
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Cache-Control'
        });

        // Send the emergency response immediately
        res.write(`data: ${JSON.stringify({ content: emergencyResponse })}\n\n`);
        res.write(`data: ${JSON.stringify({
          highRisk: true,
          sosSent: sosResult.success,
          sosMessage: sosResult.success ? "A mental health professional has been contacted for you." : "Failed to contact therapist. Please call emergency services.",
          showPopup: true,
          popupMessage: "A mental health professional has been contacted for you."
        })}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
      } else {
        return res.status(200).json({
          success: true,
          highRisk: true,
          sosSent: sosResult.success,
          sosMessage: sosResult.success ? "A mental health professional has been contacted for you." : "Failed to contact therapist. Please call emergency services.",
          showPopup: true,
          popupMessage: "A mental health professional has been contacted for you.",
          data: {
            response: emergencyResponse,
            timestamp: new Date(),
            source: 'emergency'
          }
        });
      }
      return;
    }

    // Check for crisis indicators (existing logic)
    const crisisAnalysis = await CrisisDetector.analyzeMessage(message);
    if (crisisAnalysis.requiresIntervention) {
      return res.status(200).json({
        success: true,
        crisis: true,
        data: {
          response: "I'm concerned about what you've shared. Your safety is important. Let me connect you with professional help immediately.",
          level: crisisAnalysis.level,
          recommendations: crisisAnalysis.recommendations
        }
      });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      // Fallback to original static responses if no API key
      const staticResponses = [
        "I'm here to listen. Can you tell me more about how you're feeling?",
        "Thank you for sharing that with me. It takes courage to open up.",
        "I understand you're going through a difficult time. You're not alone in this.",
        "Your feelings are valid. Let's talk about what might help you feel better.",
        "It sounds like you're carrying a heavy burden. I'm here to support you through this.",
        "What you're experiencing matters. Let's work through this together."
      ];

      const aiResponse = staticResponses[Math.floor(Math.random() * staticResponses.length)];

      return res.status(200).json({
        success: true,
        data: {
          response: aiResponse,
          timestamp: new Date(),
          source: 'fallback'
        }
      });
    }

    if (stream) {
      // Set headers for Server-Sent Events (SSE)
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
      });

      // System prompt for empathetic AI companion
      const systemPrompt = `You are Mitra, a compassionate and empathetic AI mental health companion. Your role is to:

1. Listen actively and respond with genuine empathy
2. Provide emotional support and validation
3. Ask gentle, open-ended questions to help users explore their feelings
4. Offer practical coping strategies when appropriate
5. Maintain a warm, caring, and supportive tone
6. Avoid giving medical advice or diagnoses
7. Encourage professional help when needed

Guidelines:
- Use "I" statements to show you're engaged
- Validate feelings before offering solutions
- Keep responses conversational and natural (2-4 sentences)
- Use simple, clear language
- Be supportive but not overly cheerful
- If someone mentions self-harm or suicide, prioritize their safety

You are talking to someone who may be vulnerable, so be extra gentle and supportive.`;

      try {
        const stream = await anthropic.messages.create({
          model: 'claude-3-haiku-20240307',
          max_tokens: 512,
          temperature: 0.7,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: message
            }
          ],
          stream: true
        });

        let fullResponse = '';

        for await (const chunk of stream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.text) {
            const text = chunk.delta.text;
            fullResponse += text;

            // Send the chunk to client
            res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
          }
        }

        // End the stream
        res.write('data: [DONE]\n\n');
        res.end();

        // Log conversation for analytics (optional)
        console.log(`Voice chat: User message processed, response length: ${fullResponse.length}`);

      } catch (streamError) {
        console.error('Claude SDK streaming error:', streamError);
        res.write(`data: ${JSON.stringify({
          error: 'Streaming service temporarily unavailable',
          fallback: true
        })}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
      }

    } else {
      // Non-streaming response
      const systemPrompt = `You are Mitra, a compassionate and empathetic AI mental health companion. Listen actively, respond with empathy, validate feelings, and provide emotional support in a warm, caring tone.`;

      const response = await anthropic.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 512,
        temperature: 0.7,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: message
          }
        ]
      });

      const aiResponse = response.content[0].text;

      res.status(200).json({
        success: true,
        data: {
          response: aiResponse,
          timestamp: new Date(),
          source: 'claude-sdk'
        }
      });
    }

  } catch (error) {
    console.error('Voice chat error:', error);

    // Fallback response
    const fallbackResponses = [
      "I'm here to support you. I'm having trouble responding right now, but please know that your feelings are valid.",
      "I want to help you, but I'm experiencing some technical difficulties. Your feelings matter, and I'm listening.",
      "I apologize for the technical issue. Please know that I'm here for you and want to support you."
    ];

    const fallbackResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];

    res.status(200).json({
      success: true,
      data: {
        response: fallbackResponse,
        timestamp: new Date(),
        source: 'fallback-error'
      }
    });
  }
});

module.exports = router;