import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import socketService from '../services/socket';

const CircleChat = ({ circle, onLeave }) => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (circle) {
      loadMessages();
      setupSocketListeners();
    }

    return () => {
      cleanupSocketListeners();
    };
  }, [circle]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      const response = await api.circles.getMessages(circle.id);

      if (response.success) {
        setMessages(response.data.messages || []);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const setupSocketListeners = () => {
    socketService.onMessage((data) => {
      if (data.circleId === circle.id) {
        setMessages(prev => [...prev, {
          ...data,
          timestamp: new Date(data.timestamp)
        }]);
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
    socketService.off('new_message');
    socketService.off('user-typing');
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim() || isLoading) return;

    const messageContent = message.trim();
    setMessage('');
    setIsLoading(true);

    try {
      // Send message via API
      const response = await api.circles.sendMessage(circle.id, {
        content: messageContent,
        messageType: 'text'
      });

      if (response.success) {
        // Add user message immediately for better UX
        const userMessage = {
          id: response.data.message.id,
          content: messageContent,
          senderType: 'user',
          senderName: 'You',
          timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);

        // Emit via socket for real-time updates
        socketService.sendCircleMessage(circle.id, {
          ...userMessage,
          circleId: circle.id
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // Restore message on error
      setMessage(messageContent);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTyping = (e) => {
    const value = e.target.value;
    setMessage(value);

    if (!isTyping && value.length > 0) {
      setIsTyping(true);
      socketService.startCircleTyping(circle.id);
    } else if (isTyping && value.length === 0) {
      setIsTyping(false);
      socketService.stopCircleTyping(circle.id);
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getMessageClass = (senderType, isModerator) => {
    if (senderType === 'user') {
      return 'bg-blue-600 text-white ml-auto max-w-xs lg:max-w-md';
    } else if (senderType === 'ai' && isModerator) {
      return 'bg-purple-100 text-purple-900 max-w-xs lg:max-w-md border-l-4 border-purple-500';
    } else if (senderType === 'ai') {
      return 'bg-gray-100 text-gray-900 max-w-xs lg:max-w-md';
    }
    return 'bg-gray-100 text-gray-900 max-w-xs lg:max-w-md';
  };

  const getSenderName = (message) => {
    if (message.senderType === 'user') {
      return message.senderName || 'Anonymous';
    } else if (message.senderType === 'ai') {
      return message.senderName || 'Mitra AI';
    }
    return 'System';
  };

  const getSenderAvatar = (senderType, isModerator) => {
    if (senderType === 'ai' && isModerator) {
      return '🤖'; // AI Moderator
    } else if (senderType === 'ai') {
      return '🧠'; // AI Support
    } else if (senderType === 'user') {
      return '👤'; // User
    }
    return '📢'; // System
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <button
            onClick={onLeave}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h3 className="font-semibold text-gray-900">{circle.name}</h3>
            <p className="text-sm text-gray-500">
              {circle.currentMembers} members • {circle.type}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {circle.aiFacilitator?.isActive && (
            <div className="flex items-center space-x-1 text-xs text-purple-600">
              <span>🤖</span>
              <span>AI Guide Active</span>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">💬</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Welcome to {circle.name}
            </h3>
            <p className="text-gray-600 max-w-sm mx-auto">
              This is a safe space to share and support each other. Be kind and respectful.
            </p>
            <p className="text-sm text-gray-500 mt-2">
              An AI guide is here to help facilitate conversations.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.senderType === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`rounded-lg px-4 py-2 ${getMessageClass(message.senderType, message.isModerator)}`}>
                {/* Sender info for non-user messages */}
                {message.senderType !== 'user' && (
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-sm">{getSenderAvatar(message.senderType, message.isModerator)}</span>
                    <span className="text-xs font-medium opacity-75">
                      {getSenderName(message)}
                    </span>
                    <span className="text-xs opacity-60">{formatTime(new Date(message.timestamp))}</span>
                  </div>
                )}

                {/* Message content */}
                <p className="text-sm whitespace-pre-wrap break-words">
                  {message.content}
                </p>

                {/* Time for user messages */}
                {message.senderType === 'user' && (
                  <div className="text-xs opacity-75 mt-1 text-right">
                    {formatTime(new Date(message.timestamp))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {/* Typing indicator */}
        {typingUsers.size > 0 && (
          <div className="flex items-center space-x-2 text-gray-500 text-sm">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
            <span>Someone is typing...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          <input
            type="text"
            value={message}
            onChange={handleTyping}
            placeholder="Share your thoughts with the circle..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!message.trim() || isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              'Send'
            )}
          </button>
        </form>

        {/* Guidelines */}
        <div className="mt-3 text-xs text-gray-500 flex items-center space-x-4">
          <span>💙 Be supportive</span>
          <span>🤝 Respect others</span>
          <span>🔒 Confidential</span>
          <span>🤖 AI-moderated</span>
        </div>
      </div>
    </div>
  );
};

export default CircleChat;