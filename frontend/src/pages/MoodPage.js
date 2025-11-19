import React from 'react';

const MoodPage = () => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          How are you feeling today?
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Track your mood and emotional patterns to better understand yourself.
        </p>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
        <div className="text-6xl mb-4">🚧</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Mood Tracking Coming Soon
        </h2>
        <p className="text-gray-600">
          We're building amazing mood tracking features for you!
        </p>
      </div>
    </div>
  );
};

export default MoodPage;