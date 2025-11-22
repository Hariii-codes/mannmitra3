import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVoice } from '../hooks/useVoice';
import CrisisModal from '../components/CrisisModal';

const ChatbotPage = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  const [crisisData, setCrisisData] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef(null);

  // Cleanup function for component unmount
  useEffect(() => {
    return () => {
      // Clean up global functions when component unmounts
      if (window.closeSOSModal) {
        delete window.closeSOSModal;
      }
      // Clean up any existing modal
      const existingModal = document.getElementById('sos-modal-backdrop');
      if (existingModal) {
        existingModal.remove();
      }
      // Restore body scrolling
      document.body.style.overflow = '';
    };
  }, []);

  // Handle voice transcript
  const handleVoiceTranscript = async (transcriptText) => {
    // Check for crisis indicators first
    const isCrisis = checkForCrisis(transcriptText);
    if (isCrisis) {
      setIsProcessing(false);
      return;
    }

    // Add user message
    const userMessage = {
      id: `user-${Date.now()}`,
      content: transcriptText,
      senderType: 'user',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);

    // Get AI response
    await getAIResponse(transcriptText);
  };

  // Handle crisis detection
  const handleCrisisDetected = (crisisInfo) => {
    setCrisisData(crisisInfo);
    setShowCrisisModal(true);
    stopListening();
    stopSpeaking();
    setIsProcessing(false);
  };

  // Initialize voice hook with default enabled state
  const voiceHook = useVoice({
    enabled: true, // Default to voice mode enabled
    onTranscript: handleVoiceTranscript,
    onCrisisDetected: handleCrisisDetected
  });

  const {
    isListening,
    isSpeaking,
    isProcessing: voiceIsProcessing,
    transcript,
    interimTranscript,
    error,
    isSupported,
    voiceMode,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    toggleVoiceMode,
    checkForCrisis,
    clearError,
    canUseVoice
  } = voiceHook;

  // Debug voice hook state
  console.log('Voice hook state:', {
    isSupported,
    voiceMode,
    canUseVoice,
    isListening,
    isSpeaking
  });

  // Initialize with welcome message
  useEffect(() => {
    const welcomeMessage = {
      id: 'welcome',
      content: "Hi! I'm Mitra, your emotional support companion. I'm here to listen and support you. How are you feeling today?",
      senderType: 'ai',
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);

    // Don't auto-speak welcome message to avoid browser autoplay restrictions
    // Users can interact with the page first to enable audio
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getAIResponse = async (userMessage) => {
    setIsLoading(true);
    setIsProcessing(true);

    try {
      const response = await fetch('http://localhost:5003/api/ai/voice-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          targetLanguage: 'en',
          stream: true
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let aiResponseText = '';

      // Add placeholder message for streaming
      const aiMessageId = `ai-${Date.now()}`;
      const aiMessage = {
        id: aiMessageId,
        content: '',
        senderType: 'ai',
        timestamp: new Date(),
        isStreaming: true
      };
      setMessages(prev => [...prev, aiMessage]);

      let highRiskDetected = false;
      let sosSent = false;
      let showPopup = false;
      let popupMessage = "";

      // Process streaming response
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);

              // Check for high-risk detection with SOS
              if (parsed.highRisk) {
                highRiskDetected = true;
                sosSent = parsed.sosSent || false;
                showPopup = parsed.showPopup || false;
                popupMessage = parsed.popupMessage || "A mental health professional has been contacted for you.";
                console.log('🚨 High-risk phrase detected, SOS sent:', sosSent, 'Show popup:', showPopup);
              }

              if (parsed.content) {
                aiResponseText += parsed.content;

                // Update message content
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, content: aiResponseText }
                      : msg
                  )
                );
              }
            } catch (e) {
              console.error('Error parsing streaming data:', e);
            }
          }
        }
      }

      // Finalize message
      setMessages(prev =>
        prev.map(msg =>
          msg.id === aiMessageId
            ? { ...msg, isStreaming: false, content: aiResponseText }
            : msg
        )
      );

      // Speak the response automatically if voice mode is enabled (no user interaction required)
      console.log('Voice synthesis check:', {
        voiceMode,
        aiResponseText,
        aiResponseTextLength: aiResponseText?.length
      });

      if (voiceMode && aiResponseText) {
        console.log('Automatically speaking AI response:', aiResponseText);

        // Direct speech synthesis - bypass any hook issues
        if ('speechSynthesis' in window) {
          // Cancel any ongoing speech
          window.speechSynthesis.cancel();

          const utterance = new SpeechSynthesisUtterance(aiResponseText);
          utterance.rate = 0.9;
          utterance.pitch = 1;
          utterance.volume = 0.8;
          utterance.lang = 'en-US';

          // Select a female voice for more empathetic tone
          const voices = window.speechSynthesis.getVoices();
          const femaleVoice = voices.find(voice =>
            voice.name.includes('Female') ||
            voice.name.includes('Samantha') ||
            voice.name.includes('Karen') ||
            voice.name.includes('Alex') ||
            voice.name.includes('Victoria')
          );
          if (femaleVoice) {
            utterance.voice = femaleVoice;
          }

          utterance.onstart = () => {
            console.log('✅ Auto voice synthesis started');
            // setIsSpeaking is handled by the voice hook
          };

          utterance.onend = () => {
            console.log('✅ Auto voice synthesis ended');
            // setIsSpeaking is handled by the voice hook
          };

          utterance.onerror = (event) => {
            console.error('❌ Auto voice synthesis error:', event.error);
            // setIsSpeaking is handled by the voice hook
          };

          // Use a small delay to ensure the message is displayed first
          setTimeout(() => {
            window.speechSynthesis.speak(utterance);
          }, 300);
        } else {
          console.log('❌ Speech synthesis not supported');
        }
      } else {
        console.log('Voice synthesis skipped - voice mode disabled or no response text');
      }

      // Handle sequential SOS flow if high-risk was detected
      if (highRiskDetected && showPopup) {
        console.log('🚨 Sequential SOS flow initiated - AI speaks first, then popup');
        console.log('🚨 High-risk message:', aiResponseText);
        console.log('🚨 Popup message:', popupMessage);

        // Phase 1: AI speaks the emergency response first
        if (voiceMode && aiResponseText && 'speechSynthesis' in window) {
          // Wait a bit for the message to be fully processed, then speak
          setTimeout(() => {
            console.log('🔊 AI speaking emergency response first...');

            // Cancel any existing speech
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(aiResponseText);
            utterance.rate = 0.8; // Slower for emergency messages
            utterance.pitch = 1.0;
            utterance.volume = 0.9;
            utterance.lang = 'en-US';

            // Add a short pause before speaking for emphasis
            utterance.onstart = () => {
              console.log('🔊 Emergency voice response started');
            };

            utterance.onend = () => {
              console.log('🔊 Emergency voice response completed - Showing popup now');
              // Phase 2: Show the popup immediately after AI finishes speaking
              setTimeout(() => {
                showDetailedSOSPopup(popupMessage);
                console.log('✅ Enhanced SOS popup displayed after AI speech');
              }, 500); // Small pause for better user experience
            };

            utterance.onerror = (event) => {
              console.error('❌ Emergency voice synthesis error:', event.error);
              // Still show popup even if voice fails
              showDetailedSOSPopup(popupMessage);
              console.log('✅ Enhanced SOS popup displayed (voice failed)');
            };

            window.speechSynthesis.speak(utterance);
          }, 1000); // 1 second delay before speaking
        } else {
          // Non-voice mode - show popup immediately
          console.log('📱 Non-voice mode - showing popup immediately');
          showDetailedSOSPopup(popupMessage);
          console.log('✅ Enhanced SOS popup displayed');
        }
      }

    } catch (error) {
      console.error('Error getting AI response:', error);

      // Add error message
      const errorMessage = {
        id: `error-${Date.now()}`,
        content: "I'm having trouble responding right now, but I'm here to support you. Could you try again?",
        senderType: 'ai',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);

      if (voiceMode && canUseVoice) {
        speak(errorMessage.content);
      }
    } finally {
      setIsLoading(false);
      setIsProcessing(false);
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!textInput.trim() || isLoading) return;

      const messageText = textInput.trim();
    setTextInput('');

    // Check for crisis indicators
    const isCrisis = checkForCrisis(messageText);
    if (isCrisis) return;

    // Add user message
    const userMessage = {
      id: `user-${Date.now()}`,
      content: messageText,
      senderType: 'user',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);

    // Get AI response
    await getAIResponse(messageText);
  };

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleCrisisModalClose = () => {
    setShowCrisisModal(false);
    navigate('/hotlines');
  };

  const handleManualSpeak = () => {
    // Find the last AI message and speak it
    const lastAIMessage = [...messages].reverse().find(msg => msg.senderType === 'ai');
    console.log('Manual speak attempt:', {
      lastAIMessage,
      content: lastAIMessage?.content
    });

    if (lastAIMessage && lastAIMessage.content) {
      console.log('Speaking manually:', lastAIMessage.content);

      // Direct speech synthesis
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(lastAIMessage.content);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 0.8;
        utterance.lang = 'en-US';

        utterance.onstart = () => {
          console.log('✅ Manual voice synthesis started');
          // setIsSpeaking is handled by the voice hook
        };

        utterance.onend = () => {
          console.log('✅ Manual voice synthesis ended');
          // setIsSpeaking is handled by the voice hook
        };

        utterance.onerror = (event) => {
          console.error('❌ Manual voice synthesis error:', event.error);
          // setIsSpeaking is handled by the voice hook
        };

        window.speechSynthesis.speak(utterance);
      } else {
        console.log('❌ Speech synthesis not supported');
      }
    } else {
      console.log('❌ No AI message to speak');
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Enhanced SOS popup with numbered crisis options
  const showDetailedSOSPopup = (sosMessage) => {
    // Remove any existing SOS modal first
    const existingModal = document.getElementById('sos-modal-backdrop');
    if (existingModal) {
      existingModal.remove();
    }

    // Make closeSOSModal function globally accessible
    window.closeSOSModal = () => {
      const modal = document.getElementById('sos-modal-backdrop');
      if (modal) {
        modal.remove();
        // Restore body scrolling
        document.body.style.overflow = '';
        // Redirect to resources page after closing
        window.location.href = '/hotlines';
      }
    };

    const modalHTML = `
      <div id="sos-modal-backdrop" style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.75);
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      ">
        <div id="sos-modal" style="
          background: white;
          border-radius: 20px;
          max-width: 500px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
          box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
          animation: sosSlideIn 0.3s ease-out;
          position: relative;
        ">
          <div style="
            background: linear-gradient(135deg, #ef4444, #dc2626);
            color: white;
            padding: 30px;
            border-radius: 20px 20px 0 0;
            text-align: center;
            position: relative;
          ">
            <div style="
              font-size: 48px;
              margin-bottom: 15px;
              animation: sosPulse 2s infinite;
            ">🚨</div>
            <h2 style="
              margin: 0;
              font-size: 24px;
              font-weight: 700;
            ">Immediate Help Available</h2>
            <p style="
              margin: 10px 0 0 0;
              font-size: 16px;
              opacity: 0.9;
            ">${sosMessage}</p>
            <p style="
              margin: 5px 0 0 0;
              font-size: 14px;
              opacity: 0.8;
              font-weight: 600;
            ">📱 A mental health professional has been notified via Telegram</p>
          </div>

          <div style="padding: 30px 25px;">
            <h3 style="
              color: #1f2937;
              font-size: 18px;
              font-weight: 600;
              margin: 0 0 20px 0;
              text-align: center;
            ">Choose Immediate Support Option:</h3>

            <div style="space-y: 12px;">
              <button onclick="window.open('tel:9152987821', '_self')" style="
                display: block;
                width: 100%;
                padding: 18px 20px;
                margin: 0 0 12px 0;
                background: #10b981;
                color: white;
                border: none;
                border-radius: 12px;
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                text-align: left;
                transition: all 0.2s ease;
              " onmouseover="this.style.background='#059669'" onmouseout="this.style.background='#10b981'">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                  <div>
                    <div style="font-size: 18px; font-weight: 700;">1️⃣ Call Emergency Helpline</div>
                    <div style="font-size: 14px; opacity: 0.9; margin-top: 2px;">9152987821 - Available 24/7</div>
                  </div>
                  <div style="font-size: 24px;">📞</div>
                </div>
              </button>

              <button onclick="window.open('https://t.me/Mann_MitraSOS_bot', '_blank')" style="
                display: block;
                width: 100%;
                padding: 18px 20px;
                margin: 0 0 12px 0;
                background: #3b82f6;
                color: white;
                border: none;
                border-radius: 12px;
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                text-align: left;
                transition: all 0.2s ease;
              " onmouseover="this.style.background='#2563eb'" onmouseout="this.style.background='#3b82f6'">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                  <div>
                    <div style="font-size: 18px; font-weight: 700;">2️⃣ Chat with Mental Health Support</div>
                    <div style="font-size: 14px; opacity: 0.9; margin-top: 2px;">@Mann_MitraSOS_bot - Telegram Support</div>
                  </div>
                  <div style="font-size: 24px;">💬</div>
                </div>
              </button>

              <button onclick="window.location.href='/hotlines'" style="
                display: block;
                width: 100%;
                padding: 18px 20px;
                margin: 0 0 12px 0;
                background: #8b5cf6;
                color: white;
                border: none;
                border-radius: 12px;
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                text-align: left;
                transition: all 0.2s ease;
              " onmouseover="this.style.background='#7c3aed'" onmouseout="this.style.background='#8b5cf6'">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                  <div>
                    <div style="font-size: 18px; font-weight: 700;">3️⃣ Browse Crisis Hotlines</div>
                    <div style="font-size: 14px; opacity: 0.9; margin-top: 2px;">View all available resources</div>
                  </div>
                  <div style="font-size: 24px;">📋</div>
                </div>
              </button>

              <button onclick="window.open('tel:112', '_self')" style="
                display: block;
                width: 100%;
                padding: 18px 20px;
                margin: 0 0 20px 0;
                background: #f59e0b;
                color: white;
                border: none;
                border-radius: 12px;
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                text-align: left;
                transition: all 0.2s ease;
              " onmouseover="this.style.background='#d97706'" onmouseout="this.style.background='#f59e0b'">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                  <div>
                    <div style="font-size: 18px; font-weight: 700;">4️⃣ Call Emergency Services</div>
                    <div style="font-size: 14px; opacity: 0.9; margin-top: 2px;">112 - Police, Ambulance, Fire</div>
                  </div>
                  <div style="font-size: 24px;">🚑</div>
                </div>
              </button>
            </div>

            <div style="
              background: #fef3c7;
              border: 2px solid #f59e0b;
              border-radius: 10px;
              padding: 15px;
              margin-bottom: 20px;
            ">
              <div style="display: flex; align-items: center; margin-bottom: 8px;">
                <span style="font-size: 20px; margin-right: 8px;">💡</span>
                <strong style="color: #92400e; font-size: 14px;">Important:</strong>
              </div>
              <p style="
                margin: 0;
                color: #92400e;
                font-size: 13px;
                line-height: 1.4;
              ">You are not alone. Help is available 24/7. These services are free, confidential, and staffed by trained professionals who care about your wellbeing.</p>
            </div>

            <button onclick="closeSOSModal()" style="
              width: 100%;
              padding: 15px;
              background: #6b7280;
              color: white;
              border: none;
              border-radius: 10px;
              font-size: 15px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.2s ease;
            " onmouseover="this.style.background='#4b5563'" onmouseout="this.style.background='#6b7280'">
              Close and Continue to Support Resources
            </button>
          </div>
        </div>
      </div>

      <style>
        @keyframes sosSlideIn {
          from {
            opacity: 0;
            transform: scale(0.9) translateY(-20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes sosPulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.1);
          }
        }
      </style>

      <script>
        // Close modal when clicking outside
        document.getElementById('sos-modal-backdrop').addEventListener('click', function(e) {
          if (e.target === this) {
            window.closeSOSModal();
          }
        });

        // Add keyboard support
        document.addEventListener('keydown', function(e) {
          if (e.key === 'Escape') {
            window.closeSOSModal();
          } else if (e.key >= '1' && e.key <= '4') {
            // Number keys trigger corresponding actions
            const buttons = document.querySelectorAll('#sos-modal button[onclick]');
            const buttonIndex = parseInt(e.key) - 1;
            if (buttons[buttonIndex]) {
              buttons[buttonIndex].click();
            }
          }
        });
      </script>
    `;

    // Add the modal to the body
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Prevent body scrolling
    document.body.style.overflow = 'hidden';

    // Log for debugging
    console.log('✅ Enhanced SOS modal with numbered options displayed');
  };

  // Show fallback UI if voice is not supported
  if (!isSupported) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-6xl mb-4">😔</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Voice Not Supported</h2>
          <p className="text-gray-600 mb-6">
            Your browser doesn't support voice features. Please use Chrome, Edge, or Safari for the best experience.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              ← Back
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Mitra AI Companion</h1>
              <p className="text-sm text-gray-500">
                {voiceMode ? 'Voice Mode - Tap mic to talk' : 'Text Mode - Type your message'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={toggleVoiceMode}
              className={`px-4 py-2 rounded-lg transition-colors ${
                voiceMode
                  ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {voiceMode ? '🎙️ Voice On' : '📝 Text On'}
            </button>

            {voiceMode && (
              <>
                <button
                  onClick={handleManualSpeak}
                  disabled={!messages.some(m => m.senderType === 'ai')}
                  className="px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors text-sm"
                  title="Speak last AI response"
                >
                  🔊 Speak
                </button>
                <button
                  onClick={() => {
                    if ('speechSynthesis' in window) {
                      const testUtterance = new SpeechSynthesisUtterance('Voice synthesis is now working!');
                      testUtterance.rate = 0.9;
                      testUtterance.pitch = 1;
                      testUtterance.volume = 0.8;
                      testUtterance.onstart = () => console.log('✅ Test voice started');
                      testUtterance.onend = () => console.log('✅ Test voice ended');
                      testUtterance.onerror = (e) => console.error('❌ Test voice error:', e.error);
                      window.speechSynthesis.speak(testUtterance);
                    }
                  }}
                  className="px-3 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors text-sm"
                  title="Test voice synthesis"
                >
                  🎯 Test Voice
                </button>
              </>
            )}

            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">
                Online - Voice Ready
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-red-600">⚠️</span>
              <span className="text-sm text-red-700">{error}</span>
            </div>
            <button
              onClick={clearError}
              className="text-red-600 hover:text-red-700"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
          {messages.map((message, index) => (
            <div
              key={message.id || index}
              className={`flex ${message.senderType === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                  message.senderType === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-900 shadow-md border border-gray-100'
                } ${
                  message.isStreaming ? 'animate-pulse' : ''
                }`}
              >
                <p className="text-sm leading-relaxed">{message.content}</p>
                <p className={`text-xs mt-2 ${
                  message.senderType === 'user'
                    ? 'text-blue-100'
                    : 'text-gray-400'
                }`}>
                  {formatTime(message.timestamp)}
                </p>
              </div>
            </div>
          ))}

          {/* Voice Status Indicator */}
          {isListening && (
            <div className="flex justify-start">
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center space-x-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-red-700">
                  Listening... {interimTranscript && `"${interimTranscript}"`}
                </span>
              </div>
            </div>
          )}

          {/* AI Thinking Indicator */}
          {(isLoading || isProcessing || voiceIsProcessing) && (
            <div className="flex justify-start">
              <div className="bg-white rounded-lg px-4 py-3 shadow-md border border-gray-100">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <span className="text-sm text-gray-600">Mitra is thinking...</span>
                </div>
              </div>
            </div>
          )}

          {/* Speaking Indicator */}
          {isSpeaking && (
            <div className="flex justify-start">
              <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2 flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-green-700">Speaking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4">
          {voiceMode ? (
            /* Voice Mode Controls */
            <div className="flex items-center justify-center space-x-4">
              <button
                onClick={handleMicClick}
                disabled={isLoading || isProcessing || isSpeaking}
                className={`relative p-6 rounded-full transition-all transform ${
                  isListening
                    ? 'bg-red-500 hover:bg-red-600 scale-110 animate-pulse'
                    : 'bg-blue-600 hover:bg-blue-700 hover:scale-105'
                } ${(isLoading || isProcessing || isSpeaking) ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                  />
                </svg>
                {isListening && (
                  <div className="absolute inset-0 rounded-full border-4 border-red-300 animate-ping"></div>
                )}
              </button>

              <div className="text-center">
                <p className="text-sm font-medium text-gray-900">
                  {isListening ? 'Tap to stop listening' : 'Tap to start talking'}
                </p>
                {transcript && (
                  <p className="text-xs text-gray-500 mt-1">You said: "{transcript}"</p>
                )}
              </div>
            </div>
          ) : (
            /* Text Mode Input */
            <form onSubmit={handleTextSubmit} className="flex items-center space-x-3">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type your message here..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!textInput.trim() || isLoading}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                Send
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Crisis Modal */}
      {showCrisisModal && (
        <CrisisModal
          isOpen={showCrisisModal}
          onClose={handleCrisisModalClose}
          crisisData={crisisData}
        />
      )}
    </div>
  );
};

export default ChatbotPage;