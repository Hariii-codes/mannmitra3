import React, { useState, useEffect } from 'react';
import ChatInterface from '../components/ChatInterface';
import api from '../services/api';
import socketService from '../services/socket';
import { useAuthStore } from '../store/authStore';

const ChatPage = () => {
  const [activeChatId, setActiveChatId] = useState(null);
  const [activeChatType, setActiveChatType] = useState('ai-support');
  const [chats, setChats] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user, token, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated && token) {
      // Connect to socket service
      socketService.connect(token);

      if (user) {
        socketService.joinUserRoom(user._id);
      }

      loadChats();
    }

    return () => {
      socketService.disconnect();
    };
  }, [isAuthenticated, token, user]);

  const loadChats = async () => {
    try {
      const response = await api.chat.getChats();
      if (response.success) {
        setChats(response.data.chats || []);
      }
    } catch (error) {
      console.error('Error loading chats:', error);
    }
  };

  const startAIChat = async () => {
    setIsLoading(true);

    try {
      // Check if AI chat already exists
      const existingAIChat = chats.find(chat => chat.type === 'ai-support');

      if (existingAIChat) {
        setActiveChatId(existingAIChat.id);
        setActiveChatType('ai-support');
      } else {
        // Create new AI chat
        const response = await api.chat.createChat({
          type: 'ai-support'
        });

        if (response.success) {
          const newChat = response.data.chat;
          setChats(prev => [newChat, ...prev]);
          setActiveChatId(newChat.id);
          setActiveChatType('ai-support');
        }
      }
    } catch (error) {
      console.error('Error starting AI chat:', error);
      alert('Failed to start chat. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectChat = (chat) => {
    setActiveChatId(chat.id);
    setActiveChatType(chat.type);

    // Join circle if it's a circle chat
    if (chat.type === 'circle' && chat.CircleId) {
      socketService.joinCircle(chat.CircleId.toString());
    }
  };

  const goBackToList = () => {
    setActiveChatId(null);
    setActiveChatType('ai-support');
  };

  if (activeChatId) {
    return (
      <div className="h-full">
        <ChatInterface
          chatId={activeChatId}
          chatType={activeChatType}
          onBack={goBackToList}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Start a Conversation
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Chat with our AI companion or join a support circle.
        </p>
      </div>

      {/* Quick Start Options */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* AI Support */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="text-4xl">🤖</div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Chat with Mitra AI</h3>
              <p className="text-gray-600">Your anonymous mental health companion</p>
            </div>
          </div>

          <ul className="space-y-2 mb-6 text-sm text-gray-700">
            <li className="flex items-center space-x-2">
              <span className="text-green-500">✓</span>
              <span>24/7 available support</span>
            </li>
            <li className="flex items-center space-x-2">
              <span className="text-green-500">✓</span>
              <span>Completely anonymous</span>
            </li>
            <li className="flex items-center space-x-2">
              <span className="text-green-500">✓</span>
              <span>Free and confidential</span>
            </li>
          </ul>

          <button
            onClick={startAIChat}
            disabled={isLoading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Starting...' : 'Start AI Chat'}
          </button>
        </div>

        {/* Support Circles */}
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-6">
          <div className="flex items-center space-x-4 mb-4">
            <div className="text-4xl">👥</div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Join Support Circles</h3>
              <p className="text-gray-600">Connect with peers in similar situations</p>
            </div>
          </div>

          <ul className="space-y-2 mb-6 text-sm text-gray-700">
            <li className="flex items-center space-x-2">
              <span className="text-green-500">✓</span>
              <span>Anonymous peer support</span>
            </li>
            <li className="flex items-center space-x-2">
              <span className="text-green-500">✓</span>
              <span>Shared experiences</span>
            </li>
            <li className="flex items-center space-x-2">
              <span className="text-green-500">✓</span>
              <span>Moderated safe spaces</span>
            </li>
          </ul>

          <button
            onClick={() => window.location.href = '/circles'}
            className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Browse Circles
          </button>
        </div>
      </div>

      {/* Recent Chats */}
      {chats.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Conversations</h2>

          <div className="space-y-3">
            {chats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => selectChat(chat)}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">
                    {chat.type === 'ai-support' ? '🤖' : '👥'}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      {chat.type === 'ai-support' ? 'Mitra AI Support' : 'Circle Chat'}
                    </div>
                    <div className="text-sm text-gray-600">
                      {chat.type === 'ai-support'
                        ? 'Your AI mental health companion'
                        : 'Peer support group'}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm text-gray-500">
                    {new Date(chat.lastActivity || chat.createdAt).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-gray-400">
                    {chat.stats?.totalMessages || 0} messages
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
        <p className="text-sm text-gray-700">
          <span className="font-semibold">Feeling overwhelmed?</span> Our AI companion is trained to provide emotional support and can help you work through difficult feelings. All conversations are completely anonymous and encrypted.
        </p>
      </div>
    </div>
  );
};

export default ChatPage;