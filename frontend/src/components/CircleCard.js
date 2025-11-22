import React from 'react';

const CircleCard = ({ circle, onJoin, isLoading }) => {
  const handleJoin = () => {
    onJoin(circle.id);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'full':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type) => {
    const icons = {
      'anxiety': '🌊',
      'depression': '🌧️',
      'relationships': '💙',
      'grief': '🕊️',
      'stress': '⚡',
      'self-esteem': '⭐',
      'lgbtq+': '🏳️‍🌈',
      'students': '📚',
      'professionals': '💼',
      'general': '🤝'
    };
    return icons[type] || '🤝';
  };

  const getMemberStatusText = () => {
    const { currentMembers, maxMembers } = circle;
    if (currentMembers >= maxMembers) {
      return 'Full';
    }
    const spotsLeft = maxMembers - currentMembers;
    return `${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} left`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <span className="text-2xl">{getTypeIcon(circle.type)}</span>
          <div>
            <h3 className="font-semibold text-gray-900">{circle.name}</h3>
            <p className="text-sm text-gray-500 capitalize">{circle.type.replace('-', ' ')}</p>
          </div>
        </div>
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(circle.status)}`}>
          {circle.status || 'active'}
        </span>
      </div>

      {/* Description */}
      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
        {circle.description}
      </p>

      {/* Member Info */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div className="flex -space-x-2">
            {/* Mock avatars for members */}
            {[...Array(Math.min(circle.currentMembers, 3))].map((_, i) => (
              <div
                key={i}
                className="w-6 h-6 rounded-full bg-gray-300 border-2 border-white flex items-center justify-center text-xs font-medium text-gray-600"
              >
                {String.fromCharCode(65 + i)}
              </div>
            ))}
            {circle.currentMembers > 3 && (
              <div className="w-6 h-6 rounded-full bg-gray-400 border-2 border-white flex items-center justify-center text-xs font-medium text-white">
                +{circle.currentMembers - 3}
              </div>
            )}
          </div>
          <span className="text-sm text-gray-600">
            {circle.currentMembers} / {circle.maxMembers} members
          </span>
        </div>
        <span className="text-sm text-gray-500">
          {getMemberStatusText()}
        </span>
      </div>

      {/* Features */}
      <div className="flex flex-wrap gap-2 mb-4">
        {circle.aiFacilitator?.isActive && (
          <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
            🤖 AI Guide
          </span>
        )}
        {circle.settings?.language && circle.settings.language !== 'en' && (
          <span className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded-full">
            🌍 {circle.settings.language.toUpperCase()}
          </span>
        )}
        {circle.lastActivity && (
          <span className="px-2 py-1 bg-green-50 text-green-700 text-xs rounded-full">
            🟢 Active
          </span>
        )}
      </div>

      {/* Join Button */}
      <button
        onClick={handleJoin}
        disabled={isLoading || circle.currentMembers >= circle.maxMembers}
        className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
          isLoading
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : circle.currentMembers >= circle.maxMembers
            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Joining...
          </div>
        ) : circle.currentMembers >= circle.maxMembers ? (
          'Circle Full'
        ) : (
          'Join Circle'
        )}
      </button>

      {/* Additional Info */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>📅 Last activity: {circle.lastActivity ? new Date(circle.lastActivity).toLocaleDateString() : 'Unknown'}</span>
          <span>💬 {circle.totalMessages || 0} messages</span>
        </div>
      </div>
    </div>
  );
};

export default CircleCard;