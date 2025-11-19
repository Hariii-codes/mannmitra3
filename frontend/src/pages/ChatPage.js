import React from 'react';

const ChatPage = () => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Start a Conversation
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Chat with our AI companion or join a support circle.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
        <div className="text-6xl mb-4">💬</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Chat Features Coming Soon
        </h2>
        <p className="text-gray-600">
          We're working on secure, encrypted chat functionality!
        </p>
      </div>
    </div>
  );
};

export default ChatPage;