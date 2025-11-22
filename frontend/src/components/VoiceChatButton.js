import React, { useState, useEffect } from 'react';
import { useSpeech } from '../hooks/useSpeech';

const VoiceChatButton = ({ onTranscript, onVoiceToggle, isEnabled = true }) => {
  const {
    isListening,
    isSpeaking,
    transcript,
    error,
    isSupported,
    startListening,
    stopListening,
    stopSpeaking
  } = useSpeech();

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);

  // Handle transcript changes
  useEffect(() => {
    if (transcript && onTranscript) {
      onTranscript(transcript);
      setShowTranscript(true);
    }
  }, [transcript, onTranscript]);

  const handleMicClick = () => {
    if (!isSupported) {
      const errorMessage = error || 'Voice features not supported in this browser. Please try Chrome or Edge.';
      alert(errorMessage);
      return;
    }

    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleVoiceToggle = () => {
    const newState = !voiceEnabled;
    setVoiceEnabled(newState);

    if (!newState && isSpeaking) {
      stopSpeaking();
    }

    if (onVoiceToggle) {
      onVoiceToggle(newState);
    }
  };

  const handleUseTranscript = () => {
    if (onTranscript && transcript) {
      onTranscript(transcript, true); // true means use it directly
      setShowTranscript(false);
      // Transcript will be cleared naturally on next speech recognition
    }
  };

  const handleEditTranscript = () => {
    // This will be handled by parent component
    setShowTranscript(false);
  };

  if (!isSupported) {
    return (
      <div className="flex items-center space-x-2 text-gray-500 text-sm">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
        <span>Voice not supported</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      {/* Voice Toggle */}
      <button
        onClick={handleVoiceToggle}
        className={`p-2 rounded-full transition-colors ${
          voiceEnabled
            ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
            : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
        }`}
        title={voiceEnabled ? 'Voice responses on' : 'Voice responses off'}
      >
        {voiceEnabled ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        )}
      </button>

      {/* Microphone Button */}
      <button
        onClick={handleMicClick}
        disabled={!isEnabled}
        className={`p-3 rounded-full transition-all transform ${
          isListening
            ? 'bg-red-500 text-white scale-110 animate-pulse'
            : 'bg-blue-500 text-white hover:bg-blue-600 hover:scale-105'
        } ${!isEnabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        title={isListening ? 'Stop recording' : 'Start voice input'}
      >
        {isListening ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
      </button>

      {/* Status Text */}
      {isListening && (
        <span className="text-red-500 font-medium animate-pulse">
          Listening...
        </span>
      )}

      {isSpeaking && (
        <span className="text-blue-500 font-medium animate-pulse">
          Speaking...
        </span>
      )}

      {/* Error Display */}
      {error && (
        <span className="text-red-500 text-sm">
          {error}
        </span>
      )}

      {/* Transcript Confirmation */}
      {showTranscript && transcript && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Voice Input</h3>
            <p className="text-gray-700 mb-4">"{transcript}"</p>
            <div className="flex space-x-2">
              <button
                onClick={handleUseTranscript}
                className="flex-1 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
              >
                Use This
              </button>
              <button
                onClick={handleEditTranscript}
                className="flex-1 bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
              >
                Edit
              </button>
              <button
                onClick={() => setShowTranscript(false)}
                className="flex-1 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceChatButton;