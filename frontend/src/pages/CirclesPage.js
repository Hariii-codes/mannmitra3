import React from 'react';

const CirclesPage = () => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Support Circles
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Connect with others who understand what you're going through.
        </p>
      </div>

      <div className="bg-purple-50 border border-purple-200 rounded-lg p-8 text-center">
        <div className="text-6xl mb-4">👥</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Support Circles Coming Soon
        </h2>
        <p className="text-gray-600">
          We're building safe spaces for group support and connection!
        </p>
      </div>
    </div>
  );
};

export default CirclesPage;