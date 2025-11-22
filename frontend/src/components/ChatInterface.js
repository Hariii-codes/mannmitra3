import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import socketService from '../services/socket';
import VoiceChatButton from './VoiceChatButton';
import { useSpeech } from '../hooks/useSpeech';
import { formatTextForSpeech, getOptimalSpeechSettings, getEmpatheticVoice } from '../utils/speechUtils';

const ChatInterface = ({ chatId, onBack, chatType = 'ai-support' }) => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const messagesEndRef = useRef(null);

  const { speak, stopSpeaking } = useSpeech();

  useEffect(() => {
    if (chatId) {
      loadMessages();
      setupSocketListeners();
    }

    return () => {
      cleanupSocketListeners();
    };
  }, [chatId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      const response = await api.chat.getMessages(chatId);
      if (response.success) {
        // Decrypt messages for display (simplified)
        const decryptedMessages = response.data.messages.map(msg => ({
          ...msg,
          content: msg.contentOriginal || msg.content,
          timestamp: new Date(msg.createdAt)
        })).reverse(); // Show oldest first

        setMessages(decryptedMessages);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const setupSocketListeners = () => {
    socketService.onMessage((data) => {
      const newMessage = {
        ...data,
        timestamp: new Date(data.timestamp)
      };

      setMessages(prev => [...prev, newMessage]);

      // Speak AI responses if voice is enabled
      if (voiceEnabled && data.senderType === 'ai' && data.content) {
        speakAIResponse(data.content);
      }
    });

    socketService.onUserTyping(({ userId, isTyping: typing }) => {
      setTypingUsers(prev => {
        const newTypingUsers = new Set(prev);
        if (typing) {
          newTypingUsers.add(userId);
        } else {
          newTypingUsers.delete(userId);
        }
        return newTypingUsers;
      });
    });
  };

  const cleanupSocketListeners = () => {
    socketService.off('receive-message');
    socketService.off('user-typing');
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const speakAIResponse = async (text) => {
    if (!voiceEnabled || !text) return;

    try {
      const formattedText = formatTextForSpeech(text);
      const speechSettings = getOptimalSpeechSettings(text);
      const empatheticVoice = await getEmpatheticVoice('en');

      speak(formattedText, {
        ...speechSettings,
        voice: empatheticVoice
      });
    } catch (error) {
      console.error('Error speaking AI response:', error);
    }
  };

  const handleVoiceTranscript = (transcript, useDirectly = false) => {
    if (useDirectly) {
      setMessage(transcript);
      // Auto-send if used directly
      setTimeout(() => {
        const syntheticEvent = { preventDefault: () => {} };
        handleSendMessage(syntheticEvent);
      }, 100);
    } else {
      setMessage(transcript);
    }
  };

  const handleVoiceToggle = (enabled) => {
    setVoiceEnabled(enabled);
    if (!enabled) {
      stopSpeaking();
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim() || isLoading) return;

    const messageContent = message.trim();
    setMessage('');
    setIsLoading(true);

    try {
      // Send user message
      const response = await api.chat.sendMessage(chatId, {
        content: messageContent,
        messageType: 'text'
      });

      if (response.success) {
        // Add user message immediately for better UX
        const userMessage = {
          id: response.data.message.id,
          content: messageContent,
          senderType: 'user',
          timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);

        // Emit via socket for real-time
        socketService.sendMessage(chatId, {
          ...userMessage,
          sender: 'current-user'
        });

        // If this is an AI chat, get AI response
        if (chatType === 'ai-support') {
          await getAIResponse(messageContent);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const getAIResponse = async (userMessage) => {
    try {
      const response = await api.ai.chat(userMessage);

      if (response.success) {
        // Add AI response
        const aiMessage = {
          id: Date.now(), // temporary ID
          content: response.data.response,
          senderType: 'ai',
          timestamp: new Date(response.data.timestamp)
        };

        setMessages(prev => [...prev, aiMessage]);

        // Save AI message to chat
        await api.chat.sendMessage(chatId, {
          content: response.data.response,
          messageType: 'text'
        });

        // Emit via socket
        socketService.sendMessage(chatId, {
          ...aiMessage,
          sender: 'ai-mitra'
        });
      }
    } catch (error) {
      console.error('Error getting AI response:', error);

      // Add fallback message
      const fallbackMessage = {
        id: Date.now(),
        content: "I'm here to support you. I'm having trouble responding right now, but please know that your feelings are valid.",
        senderType: 'ai',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, fallbackMessage]);
    }
  };

  const handleTyping = (e) => {
    const value = e.target.value;
    setMessage(value);

    if (!isTyping && value.length > 0) {
      setIsTyping(true);
      socketService.startTyping(chatId, 'current-user');
    } else if (isTyping && value.length === 0) {
      setIsTyping(false);
      socketService.stopTyping(chatId, 'current-user');
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              ← Back
            </button>
          )}
          <div>
            <h3 className="font-semibold text-gray-900">
              {chatType === 'ai-support' ? 'Mitra AI Support' : 'Circle Chat'}
            </h3>
            <p className="text-sm text-gray-500">
              {chatType === 'ai-support' ? 'Your mental health companion' : 'Support group'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span className="text-sm text-gray-600">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <div className="text-4xl mb-2">
              {chatType === 'ai-support' ? '🤖' : '👥'}
            </div>
            <p>
              {chatType === 'ai-support'
                ? "Hi! I'm Mitra, your mental health companion. How are you feeling today?"
                : "Start a conversation with the circle members"}
            </p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={msg.id || index}
              className={`flex ${msg.senderType === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  msg.senderType === 'user'
                    ? 'bg-blue-600 text-white'
                    : msg.senderType === 'ai'
                    ? 'bg-gray-100 text-gray-900 border border-gray-200'
                    : 'bg-gray-200 text-gray-900'
                }`}
              >
                <p className="text-sm">{msg.content}</p>
                <p className={`text-xs mt-1 ${
                  msg.senderType === 'user'
                    ? 'text-blue-100'
                    : 'text-gray-500'
                }`}>
                  {formatTime(msg.timestamp)}
                </p>
              </div>
            </div>
          ))
        )}

        {/* Typing indicator */}
        {typingUsers.size > 0 && (
          <div className="flex justify-start">
            <div className="bg-gray-100 px-4 py-2 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 px-4 py-2 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          <VoiceChatButton
            onTranscript={handleVoiceTranscript}
            onVoiceToggle={handleVoiceToggle}
            isEnabled={!isLoading}
          />
          <input
            type="text"
            value={message}
            onChange={handleTyping}
            placeholder={
              chatType === 'ai-support'
                ? "Share what's on your mind..."
                : "Type your message..."
            }
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!message.trim() || isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;