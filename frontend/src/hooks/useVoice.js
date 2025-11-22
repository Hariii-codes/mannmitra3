import { useState, useEffect, useRef, useCallback } from 'react';
import { formatTextForSpeech, getOptimalSpeechSettings, getEmpatheticVoice, checkSpeechSupport } from '../utils/speechUtils';

export const useVoice = ({ onTranscript, onCrisisDetected, enabled = true } = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(false);
  const [voiceMode, setVoiceMode] = useState(true); // Primary voice mode
  const [volume, setVolume] = useState(0.8);
  const [speechRate, setSpeechRate] = useState(0.9);

  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const timeoutRef = useRef(null);

  useEffect(() => {
    // Check browser support for speech features
    const support = checkSpeechSupport();
    setIsSupported(support.supported);

    if (!support.supported) {
      setError('Voice features not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    // Initialize speech recognition
    initializeSpeechRecognition();

    return () => {
      cleanup();
    };
  }, []);

  const initializeSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false; // Single recognition for better accuracy
    recognition.interimResults = true; // Show interim results for better UX
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 3; // Increase alternatives for better accuracy

    // Enhanced settings for better accuracy
    if ('grammars' in SpeechRecognition) {
      const SpeechGrammarList = window.SpeechGrammarList || window.webkitSpeechGrammarList;
      if (SpeechGrammarList) {
        const grammarList = new SpeechGrammarList();
        // Add common emotional support phrases for better accuracy
        const grammar = `#JSGF V1.0;
        grammar emotionalSupport;
        public <emotion> = happy | sad | angry | anxious | depressed | worried | stressed | overwhelmed | lonely | tired | frustrated | confused | scared | nervous | excited | grateful | hopeful | peaceful | calm | relaxed;
        public <feeling> = I feel | I'm feeling | I am feeling | feeling | I feel very | I'm really feeling;
        public <help> = help | support | advice | guidance | someone to talk to | someone to listen | need help | want help;
        public <action> = talk | chat | speak | listen | help | support | understand | guide;
        public <greeting> = hi | hello | hey | good morning | good afternoon | good evening;
        public <question> = what | why | how | when | where | who | can you | could you | would you | will you;
        public <statement> = I think | I believe | I want | I need | I wish | I hope | I'm worried about | I'm concerned about | I'm thinking about;
        public <crisis> = suicide | kill myself | end my life | want to die | hurt myself | self harm | no reason to live | better off dead | can't go on | give up;
        `;
        grammarList.addFromString(grammar, 1);
        recognition.grammars = grammarList;
      }
    }

    // Event handlers for speech recognition
    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      setInterimTranscript('');
      setTranscript('');
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          // Use the best alternative with highest confidence for better accuracy
          let bestAlternative = result[0].transcript;
          let bestConfidence = result[0].confidence || 0;

          // Check all alternatives for the best one
          for (let j = 1; j < result.length; j++) {
            if (result[j].confidence > bestConfidence) {
              bestAlternative = result[j].transcript;
              bestConfidence = result[j].confidence;
            }
          }

          finalTranscript += bestAlternative;
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      if (finalTranscript) {
        const cleanedTranscript = finalTranscript.trim();
        setTranscript(cleanedTranscript);
        setInterimTranscript('');
        setIsListening(false);

        // Auto-process transcript for voice conversation
        if (enabled && onTranscript) {
          setIsProcessing(true);
          onTranscript(cleanedTranscript);
        }
      } else {
        setInterimTranscript(interimTranscript);
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      let errorMessage = `Speech recognition error: ${event.error}`;

      // User-friendly error messages
      switch (event.error) {
        case 'no-speech':
          errorMessage = 'No speech detected. Please try speaking clearly.';
          break;
        case 'audio-capture':
          errorMessage = 'Microphone not accessible. Please check your microphone permissions.';
          break;
        case 'not-allowed':
          errorMessage = 'Microphone permission denied. Please allow microphone access to use voice features.';
          break;
        case 'network':
          errorMessage = 'Network error. Please check your internet connection.';
          break;
        case 'service-not-allowed':
          errorMessage = 'Speech recognition service not available. Please try again later.';
          break;
      }

      setError(errorMessage);
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;
  };

  const startListening = useCallback(async () => {
    if (!isSupported || !recognitionRef.current || !enabled) {
      return false;
    }

    try {
      // Stop any current speech
      stopSpeaking();

      // Clear any existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Reset states
      setError(null);
      setTranscript('');
      setInterimTranscript('');
      setIsProcessing(false);

      // Start recognition with a timeout
      recognitionRef.current.start();

      // Set a timeout to auto-stop if no speech is detected
      timeoutRef.current = setTimeout(() => {
        if (isListening) {
          stopListening();
          setError('Listening timeout. Please try speaking more clearly.');
        }
      }, 8000); // 8 seconds timeout for better responsiveness

      return true;
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      setError('Failed to start speech recognition. Please try again.');
      return false;
    }
  }, [isSupported, enabled, isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, [isListening]);

  const speak = useCallback(async (text, options = {}) => {
    if (!isSupported || !synthRef.current || !text) {
      return false;
    }

    try {
      // Cancel any ongoing speech
      synthRef.current.cancel();
      setIsSpeaking(true);

      // Format text for better speech
      const formattedText = formatTextForSpeech(text);

      // Get optimal speech settings
      const speechSettings = getOptimalSpeechSettings(text);

      // Get empathetic voice
      const empatheticVoice = await getEmpatheticVoice('en');

      const utterance = new SpeechSynthesisUtterance(formattedText);

      // Apply speech settings
      utterance.rate = options.rate || speechSettings.rate;
      utterance.pitch = options.pitch || speechSettings.pitch;
      utterance.volume = options.volume || volume || speechSettings.volume;

      // Set voice
      if (options.voice) {
        utterance.voice = options.voice;
      } else if (empatheticVoice) {
        utterance.voice = empatheticVoice;
      }

      // Event handlers
      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error);

        // Handle specific errors with user-friendly messages
        switch (event.error) {
          case 'not-allowed':
            setError('🔊 Voice output blocked by browser. Click the 🔒 icon in your address bar and allow sound permissions.');
            break;
          case 'network':
            setError('🌐 Voice synthesis network error. Please check your internet connection.');
            break;
          case 'synthesis-unavailable':
            setError('🗣️ Voice synthesis not available in this browser. Text mode works perfectly!');
            break;
          case 'language-unavailable':
            setError('🌍 Voice synthesis not available for this language.');
            break;
          case 'text-too-long':
            setError('📝 Response too long for voice synthesis.');
            break;
          default:
            setError(`🔊 Voice synthesis error: ${event.error}`);
        }
        setIsSpeaking(false);
      };

      // Speak the text
      synthRef.current.speak(utterance);
      return true;

    } catch (error) {
      console.error('Error in speech synthesis:', error);
      setError('Failed to speak response');
      setIsSpeaking(false);
      return false;
    }
  }, [isSupported, volume]);

  const stopSpeaking = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const toggleVoiceMode = useCallback(() => {
    setVoiceMode(prev => !prev);
    if (!voiceMode) {
      // When enabling voice mode, stop any ongoing speech
      stopSpeaking();
    }
  }, [voiceMode, stopSpeaking]);

  const setVoiceSettings = useCallback((settings) => {
    if (settings.volume !== undefined) {
      setVolume(Math.max(0, Math.min(1, settings.volume)));
    }
    if (settings.rate !== undefined) {
      setSpeechRate(Math.max(0.5, Math.min(2, settings.rate)));
    }
  }, []);

  const checkForCrisis = useCallback((text) => {
    if (!text || !onCrisisDetected) return false;

    const crisisKeywords = [
      'want to die', 'kill myself', 'end my life', 'suicide', 'commit suicide',
      'want to end it', 'better off dead', 'no reason to live', 'give up',
      'can\'t go on', 'want to disappear', 'hurt myself', 'self harm',
      'no way out', 'final solution', 'say goodbye', 'ready to die'
    ];

    const lowerText = text.toLowerCase();
    const detectedCrisis = crisisKeywords.some(keyword => lowerText.includes(keyword));

    if (detectedCrisis) {
      onCrisisDetected({
        text,
        level: 'high',
        detected: true,
        timestamp: new Date()
      });
    }

    return detectedCrisis;
  }, [onCrisisDetected]);

  const cleanup = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  // Get available voices for settings
  const getAvailableVoices = useCallback(() => {
    return synthRef.current ? synthRef.current.getVoices() : [];
  }, []);

  // Reset error state
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Voice state
    isListening,
    isSpeaking,
    isProcessing,
    transcript,
    interimTranscript,
    error,
    isSupported,
    voiceMode,
    volume,
    speechRate,

    // Voice actions
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    toggleVoiceMode,

    // Settings and utilities
    setVoiceSettings,
    checkForCrisis,
    getAvailableVoices,
    clearError,
    cleanup,

    // Computed states
    canUseVoice: isSupported && enabled,
    isActive: isListening || isSpeaking || isProcessing
  };
};