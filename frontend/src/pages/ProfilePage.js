import React from 'react';

const ProfilePage = () => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Your Profile
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Manage your anonymous profile and preferences.
        </p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
        <div className="text-6xl mb-4">⚙️</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Profile Settings Coming Soon
        </h2>
        <p className="text-gray-600">
          We're building profile management features for you!
        </p>
      </div>
    </div>
  );
};

export default ProfilePage;