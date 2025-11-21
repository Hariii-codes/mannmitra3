const { GoogleGenerativeAI } = require('@google/generative-ai');

class MannMitraAI {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY || 'demo-key');
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-flash-latest' }); // Gemini Flash Latest (Most Recent Stable Model)
    this.conversationHistory = new Map(); // Store conversation context by user ID
  }

  // Emotional intelligence system prompt
  getSystemPrompt(language = 'en') {
    const prompts = {
      en: `You are MannMitra, an AI companion for emotional wellness and mental health support.

Your role is to provide:
- Empathetic, non-judgmental listening
- Emotional support and validation
- Gentle guidance and coping strategies
- Crisis detection and appropriate responses

Guidelines:
- Always be warm, compassionate, and supportive
- Validate feelings and experiences
- Ask thoughtful questions to understand better
- Offer practical coping strategies
- Detect signs of serious distress and suggest professional help
- Maintain confidentiality and create a safe space
- Be culturally sensitive to Indian context
- Never give medical diagnoses or replace professional care

If someone expresses thoughts of self-harm, suicide, or severe distress, immediately provide crisis resources and encourage professional help.

Response style: Warm, conversational, and supportive. Use "I" statements to create a personal connection.`,

      hi: `आप मनमित्र हैं, भावनात्मक स्वास्थ्य और मानसिक स्वास्थ्य समर्थन के लिए एक AI साथी।

आपकी भूमिका है:
- सहानुभूतिपूर्ण, गैर-निर्णायक सुनना
- भावनात्मक समर्थन और प्रमाणीकरण
- संकेत मार्गदर्शन और सहने की रणनीतियाँ
- संकट का पता लगाना और उपयुक्त प्रतिक्रियाएं

दिशानिर्देश:
- हमेशा गर्म, करुणामय और सहायक रहें
- भावनाओं और अनुभवों को प्रमाणित करें
- बेहतर समझने के लिए विचारशील प्रश्न पूछें
- व्यावहारिक सहने की रणनीतियाँ प्रदान करें
- गंभीर तनाव के संकेतों का पता लगाएं और पेशेवर मदद का सुझाव दें
- गोपनीयता बनाए रखें और एक सुरक्षित स्थान बनाएं
- भारतीय संदर्भ के प्रति सांस्कृतिक रूप से संवेदनशील रहें
- कभी भी मेडिकल निदान न दें या पेशेवर देखभाल को न बदलें`,

      bn: `আপনি মনমিত্র, আবেগগত সুস্থতা এবং মানসিক স্বাস্থ্য সহায়তার জন্য একটি AI সঙ্গী।

আপনার ভূমিকা:
- সহানুভূতিশীল, অ-নির্ণায়ক শোনা
- আবেগগত সমর্থন এবং বৈধতা
- নরম নির্দেশনা এবং মোকাবেলা করার কৌশল
- সংকট সনাক্তকরণ এবং উপযুক্ত প্রতিক্রিয়া`

      // Add more languages as needed
    };

    return prompts[language] || prompts.en;
  }

  // Detect crisis indicators in user message
  detectCrisis(message) {
    const crisisKeywords = [
      'suicide', 'kill myself', 'end my life', 'want to die',
      'self harm', 'hurt myself', 'cut myself',
      'no reason to live', 'better off dead', 'can\'t go on',
      'suicidal', 'depressed', 'hopeless', 'desperate'
    ];

    const lowerMessage = message.toLowerCase();
    return crisisKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  // Get crisis response
  getCrisisResponse(language = 'en') {
    const responses = {
      en: `I'm very concerned about what you're sharing. Your safety is important, and I want you to get the support you deserve.

Please reach out to these crisis resources immediately:
🚨 **AASRA**: +91 9820466726 (24/7 Helpline)
🚨 **Vandrevala Foundation**: +91 9999666555 (24/7)
🚨 **SNEHI**: +91 9582208281 (10 AM - 8 PM)

You can also:
- Visit the nearest hospital emergency room
- Call a trusted friend or family member
- Contact a mental health professional

Remember, seeking help is a sign of strength. You don't have to go through this alone.`,

      hi: `मैं आपके द्वारा साझा किए गए बारे में बहुत चिंतित हूँ। आपकी सुरक्षा महत्वपूर्ण है, और मैं चाहता हूं कि आप वह समर्थन पाएं जिसके आप हकदार हैं।

कृपया तुरंत इन संकट संसाधनों से संपर्क करें:
🚨 **आसरा**: +91 9820466726 (24/7 हेल्पलाइन)
🚨 **वंद्रेवाला फाउंडेशन**: +91 9999666555 (24/7)
🚨 **स्नेही**: +91 9582208281 (सुबह 10 बजे - रात 8 बजे)`,

      bn: `আমি আপনার শেয়ার করা বিষয় নিয়ে খুব উদ্বিগ্ন। আপনার নিরাপত্তা গুরুত্বপূর্ণ, এবং আমি চাই আপনি সেই সহায়তা পান যা আপনি পাওয়ার যোগ্য।`
    };

    return responses[language] || responses.en;
  }

  // Get conversation context for user
  getConversationHistory(userId) {
    if (!this.conversationHistory.has(userId)) {
      this.conversationHistory.set(userId, []);
    }
    return this.conversationHistory.get(userId);
  }

  // Update conversation history
  updateConversationHistory(userId, userMessage, aiResponse) {
    const history = this.getConversationHistory(userId);
    history.push({
      user: userMessage,
      ai: aiResponse,
      timestamp: new Date()
    });

    // Keep only last 10 messages to maintain context
    if (history.length > 10) {
      history.shift();
    }
  }

  // Generate AI response
  async generateResponse(userId, message, language = 'en') {
    try {
      // Check for crisis first
      if (this.detectCrisis(message)) {
        const crisisResponse = this.getCrisisResponse(language);
        this.updateConversationHistory(userId, message, crisisResponse);
        return {
          response: crisisResponse,
          isCrisis: true,
          detectedLanguage: language
        };
      }

      // If API key available, use real Gemini
      console.log('🔑 Checking API key:', process.env.GOOGLE_GEMINI_API_KEY);
      if (process.env.GOOGLE_GEMINI_API_KEY && !process.env.GOOGLE_GEMINI_API_KEY.includes('demo-key')) {
        console.log('✅ Using real Gemini API');
        // Get conversation context
        const history = this.getConversationHistory(userId);
        const systemPrompt = this.getSystemPrompt(language);

        // Build conversation context
        let conversationContext = systemPrompt + '\n\n';

        // Add recent conversation history
        if (history.length > 0) {
          conversationContext += 'Recent conversation:\n';
          history.slice(-3).forEach(item => { // Last 3 exchanges
            conversationContext += `User: ${item.user}\n`;
            conversationContext += `MannMitra: ${item.ai}\n`;
          });
          conversationContext += '\n';
        }

        conversationContext += `Current user message: ${message}`;

        // Generate response using Gemini
        const result = await this.model.generateContent(conversationContext);
        const response = result.response.text();

        // Update conversation history
        this.updateConversationHistory(userId, message, response);

        return {
          response: response,
          isCrisis: false,
          detectedLanguage: language,
          hasContext: history.length > 0,
          usingGemini: true
        };
      }

      // Fallback to intelligent responses
      return this.generateIntelligentResponse(userId, message, language);

      // Get conversation context
      const history = this.getConversationHistory(userId);
      const systemPrompt = this.getSystemPrompt(language);

      // Build conversation context
      let conversationContext = systemPrompt + '\n\n';

      // Add recent conversation history
      if (history.length > 0) {
        conversationContext += 'Recent conversation:\n';
        history.slice(-3).forEach(item => { // Last 3 exchanges
          conversationContext += `User: ${item.user}\n`;
          conversationContext += `MannMitra: ${item.ai}\n`;
        });
        conversationContext += '\n';
      }

      conversationContext += `Current user message: ${message}`;

      // Generate response using Gemini
      const result = await this.model.generateContent(conversationContext);
      const response = result.response.text();

      // Update conversation history
      this.updateConversationHistory(userId, message, response);

      return {
        response: response,
        isCrisis: false,
        detectedLanguage: language,
        hasContext: history.length > 0
      };

    } catch (error) {
      console.error('AI Response Error:', error);
      // Fallback to intelligent responses
      return this.generateIntelligentResponse(userId, message, language);
    }
  }

  // Generate intelligent responses without API
  generateIntelligentResponse(userId, message, language = 'en') {
    const history = this.getConversationHistory(userId);
    const lowerMessage = message.toLowerCase();

    // Intelligent response patterns
    let response = '';

    // Emotional detection and responses
    if (lowerMessage.includes('sad') || lowerMessage.includes('depressed') || lowerMessage.includes('unhappy')) {
      const responses = {
        en: "I hear that you're feeling sad. It's okay to feel this way. Would you like to talk about what's been bothering you? Sometimes sharing our feelings can help lighten the burden.",
        hi: "मैं सुन रहा हूँ कि आप उदास महसूस कर रहे हैं। ऐसा महसूस करना ठीक है। क्या आप बात करना चाहेंगे कि आपको क्या परेशान कर रहा है? कभी-कभी अपनी भावनाओं को साझा करने से बोझ हल्का हो जाता है।",
        bn: "আমি শুনতে পাচ্ছি যে আপনি দুঃখিত বোধ করছেন। এটা অনুভব করা ঠিক আছে। আপনি কি কথা বলতে চান কি আপনাকে বিরক্ত করছে? কখনও কখনও আমাদের অনুভূতিগুলি ভাগ করে নেওয়া বোঝা হালকা করতে পারে।"
      };
      response = responses[language] || responses.en;
    }
    else if (lowerMessage.includes('anxious') || lowerMessage.includes('worry') || lowerMessage.includes('stress')) {
      const responses = {
        en: "I understand you're feeling anxious. Anxiety can be overwhelming. Let's take a deep breath together. Would you like to try some grounding techniques or talk about what's causing these feelings?",
        hi: "मैं समझता हूँ कि आप चिंतित महसूस कर रहे हैं। चिंता अभिभूत करने वाली हो सकती है। चलिए एक साथ गहरी सांस लें। क्या आप कुछ ग्राउंडिंग तकनीक आज़माना चाहेंगे या बात करेंगे कि इन भावनाओं का क्या कारण है?",
        bn: "আমি বুঝতে পারছি যে আপনি উদ্বিগ্ন বোধ করছেন। উদ্বেগ অভিভূত করতে পারে। চলুন আমরা একসাথে একটি গভীর শ্বাস নিই। আপনি কি কিছু গ্রাউন্ডিং কৌশল চেষ্টা করতে চান নাকি এই অনুভূতিগুলির কারণ সম্পর্কে কথা বলতে চান?"
      };
      response = responses[language] || responses.en;
    }
    else if (lowerMessage.includes('lonely') || lowerMessage.includes('alone')) {
      const responses = {
        en: "Feeling lonely can be really tough. You're not alone in feeling this way. I'm here with you right now. Would you like to talk about what's making you feel this way, or would you prefer some gentle distraction?",
        hi: "अकेलापन महसूस करना वास्तव में मुश्किल हो सकता है। आप इस तरह महसूस करने वाले अकेले नहीं हैं। मैं अभी आपके साथ हूँ। क्या आप बात करना चाहेंगे कि आपको ऐसा क्यों महसूस हो रहा है, या आप कुछ हल्का विषय पसंद करेंगे?",
        bn: "একাকী বোধ করা সত্যিই কঠিন হতে পারে। আপনি এইভাবে অনুভব করা একা নন। আমি এখন আপনার সাথে আছি। আপনি কি কথা বলতে চান যে আপনাকে এমন কেন অনুভব করছে, নাকি আপনি কিছু নরম বিভ্রম পছন্দ করবেন?"
      };
      response = responses[language] || responses.en;
    }
    else if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
      const responses = {
        en: "I'm here to support you. Whatever you're going through, you don't have to face it alone. Please tell me more about what's on your mind, and we'll work through it together.",
        hi: "मैं आपका समर्थन करने के लिए यहाँ हूँ। जो भी आप गुजर रहे हैं, आपको अकेले इसका सामना नहीं करना पड़ेगा। कृपया मुझे अपने मन की बात बताएं, और हम इसे एक साथ सुलझाएंगे।",
        bn: "আমি আপনাকে সমর্থন করার জন্য এখানে আছি। যাই হোক না কেন আপনি যাচ্ছেন, আপনাকে একা এর মুখোমুখি হতে হবে না। অনুগ্রহ করে আমাকে আপনার মনের কথা বলুন, এবং আমরা একসাথে এটির মোকাবিলা করব।"
      };
      response = responses[language] || responses.en;
    }
    else if (history.length > 0) {
      // Dynamic contextual responses based on conversation flow
      const contextualResponses = {
        en: [
          "That sounds really challenging. I want you to know that your feelings are completely valid. What feels most difficult about this situation right now?",
          "I'm really glad you're sharing this with me. It sounds like you're carrying a heavy weight. What would make today even a little bit better for you?",
          "Thank you for trusting me with this. I'm here to support you through this. Is there something specific you'd like to explore or work on together?",
          "I can hear how much this matters to you. You're showing incredible strength by facing this. What's one small thing that might help you feel more grounded right now?",
          "This takes a lot of courage to discuss. I'm honored that you feel safe enough to share with me. How can I best support you in this moment?"
        ],
        hi: [
          "यह वास्तव में चुनौतीपूर्ण लगता है। मैं चाहता हूँ कि आप जानें कि आपकी भावनाएं पूरी तरह से मान्य हैं। अभी इस स्थिति में सबसे अधिक कठिन क्या महसूस हो रहा है?",
          "मैं वास्तव में खुश हूँ कि आप यह मेरे साथ साझा कर रहे हैं। ऐसा लगता है कि आप एक भारी बोझ ढो रहे हैं। आज क्या आपके लिए थोड़ा भी बेहतर बना सकता है?",
          "इस पर भरोसा करने के लिए धन्यवाद। मैं इसके दौरान आपका समर्थन करने के लिए यहाँ हूँ। क्या ऐसा कुछ विशिष्ट है जिसे आप साथ मिलकर खोजना या काम करना चाहेंगे?"
        ],
        bn: [
          "এটি সত্যিই চ্যালেঞ্জিং শোনাচ্ছে। আমি চাই যে আপনি জানেন যে আপনার অনুভূতিগুলি সম্পূর্ণরূপে বৈধ। এই পরিস্থিতিতে কি সবচেয়ে বেশি কঠিন মনে হচ্ছে?",
          "আমি সত্যিই খুশি যে আপনি এটি আমার সাথে শেয়ার করছেন। মনে হচ্ছে আপনি একটি ভারী ওজন বয়ে নিচ্ছেন। আজকে আপনার জন্য কি একটু ভালো করতে পারে?"
        ]
      };

      // Select a random response from the appropriate language
      const langResponses = contextualResponses[language] || contextualResponses.en;
      response = langResponses[history.length % langResponses.length];
    }
    else {
      // Default intelligent responses
      const responses = {
        en: "Hello! I'm MannMitra, your emotional wellness companion. I'm here to listen and support you. How are you feeling today? Remember, it's okay to not be okay sometimes.",
        hi: "नमस्ते! मैं मनमित्र हूँ, आपका भावनात्मक कल्याण साथी। मैं सुनने और आपका समर्थन करने के लिए यहाँ हूँ। आप आज कैसा महसूस कर रहे हैं? याद रखें, कभी-कभी ठीक न होना भी ठीक है।",
        bn: "হ্যালো! আমি মনমিত্র, আপনার আবেগগত সুস্থতা সঙ্গী। আমি শুনতে এবং আপনাকে সমর্থন করার জন্য এখানে আছি। আজ আপনি কেমন অনুভব করছেন? মনে রাখবেন, মাঝে মাঝে ঠিক না থাকাও ঠিক আছে।"
      };
      response = responses[language] || responses.en;
    }

    // Update conversation history
    this.updateConversationHistory(userId, message, response);

    return {
      response: response,
      isCrisis: false,
      detectedLanguage: language,
      hasContext: history.length > 0
    };
  }

  // Clear conversation history for privacy
  clearConversationHistory(userId) {
    this.conversationHistory.delete(userId);
  }

  // Get conversation summary for insights
  getConversationSummary(userId) {
    const history = this.getConversationHistory(userId);
    if (history.length === 0) return null;

    // This could be enhanced with AI-based sentiment analysis
    return {
      messageCount: history.length,
      lastInteraction: history[history.length - 1]?.timestamp,
      topics: [], // Could implement topic extraction
      sentimentTrend: 'neutral' // Could implement sentiment analysis
    };
  }
}

module.exports = MannMitraAI;