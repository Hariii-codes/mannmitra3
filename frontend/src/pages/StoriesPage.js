import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';

const StoriesPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const [activeView, setActiveView] = useState('feed'); // 'feed' | 'share' | 'my-stories'
  const [stories, setStories] = useState([]);
  const [myStories, setMyStories] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, hasMore: true });

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    emotionTag: 'reflection',
    isAnonymous: true
  });

  // Emotion options
  const emotionOptions = [
    { value: 'hopeful', label: 'Hopeful', emoji: '🌟', color: 'text-yellow-600' },
    { value: 'healing', label: 'Healing', emoji: '🌱', color: 'text-green-600' },
    { value: 'struggle', label: 'Struggle', emoji: '⛰️', color: 'text-gray-600' },
    { value: 'gratitude', label: 'Gratitude', emoji: '🙏', color: 'text-orange-600' },
    { value: 'reflection', label: 'Reflection', emoji: '💭', color: 'text-blue-600' },
    { value: 'breakthrough', label: 'Breakthrough', emoji: '💡', color: 'text-purple-600' },
    { value: 'challenge', label: 'Challenge', emoji: '💪', color: 'text-red-600' },
    { value: 'peace', label: 'Peace', emoji: '🕊️', color: 'text-teal-600' },
    { value: 'growth', label: 'Growth', emoji: '🌱', color: 'text-green-500' },
    { value: 'acceptance', label: 'Acceptance', emoji: '🤗', color: 'text-pink-600' }
  ];

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (activeView === 'feed') {
      loadStories();
    } else if (activeView === 'my-stories' && isAuthenticated) {
      loadMyStories();
    }
  }, [activeView, isAuthenticated]);

  const loadStories = async (page = 1, emotionFilter = 'all') => {
    setIsLoading(true);
    setError(null);

    try {
      const offset = (page - 1) * 20;
      const response = await api.stories.getStories({
        limit: 20,
        offset,
        emotionTag: emotionFilter
      });

      if (response.success) {
        if (page === 1) {
          setStories(response.data.stories);
        } else {
          setStories(prev => [...prev, ...response.data.stories]);
        }
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error('Error loading stories:', error);
      setError('Failed to load stories');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMyStories = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await api.stories.getMyStories();

      if (response.success) {
        setMyStories(response.data.stories);
      }
    } catch (error) {
      console.error('Error loading my stories:', error);
      setError('Failed to load your stories');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareStory = async (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.body.trim()) {
      setError('Please fill in both title and story fields');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await api.stories.createStory(formData);

      if (response.success) {
        // Reset form
        setFormData({
          title: '',
          body: '',
          emotionTag: 'reflection',
          isAnonymous: true
        });

        // Show success and switch to feed
        setActiveView('feed');
        loadStories(); // Reload stories to show the new one
      } else {
        setError(response.message || 'Failed to share story');
      }
    } catch (error) {
      console.error('Error sharing story:', error);
      setError('Server error sharing your story');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLikeStory = async (storyId) => {
    try {
      await api.stories.likeStory(storyId);

      // Update local state
      setStories(prev => prev.map(story =>
        story.id === storyId
          ? { ...story, likeCount: (story.likeCount || 0) + 1 }
          : story
      ));
    } catch (error) {
      console.error('Error liking story:', error);
    }
  };

  const handleDeleteStory = async (storyId) => {
    if (!confirm('Are you sure you want to delete this story?')) {
      return;
    }

    try {
      await api.stories.deleteStory(storyId);
      setMyStories(prev => prev.filter(story => story.id !== storyId));
    } catch (error) {
      console.error('Error deleting story:', error);
      setError('Failed to delete story');
    }
  };

  const formatReadingTime = (readingTime) => {
    return `${readingTime} min read`;
  };

  const formatEmotionTag = (emotionTag) => {
    const emotion = emotionOptions.find(opt => opt.value === emotionTag);
    return emotion || emotionOptions[4]; // Default to reflection
  };

  const getEmotionFilterOptions = () => [
    { value: 'all', label: 'All Emotions', emoji: '📖' },
    ...emotionOptions
  ];

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Stories</h1>
            </div>

            {/* View Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveView('feed')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeView === 'feed'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Community
              </button>
              <button
                onClick={() => setActiveView('share')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeView === 'share'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Share
              </button>
              <button
                onClick={() => setActiveView('my-stories')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeView === 'my-stories'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                My Stories
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Share View */}
        {activeView === 'share' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Share Your Story</h2>
              <p className="text-gray-600 mb-6">
                Your journey can inspire others. Share anonymously or with your name.
              </p>

              <form onSubmit={handleShareStory}>
                {/* Title */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Give your story a title..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    maxLength={200}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.title.length}/200 characters
                  </p>
                </div>

                {/* Emotion Tag */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    How does this story make you feel?
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {emotionOptions.map((emotion) => (
                      <button
                        key={emotion.value}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, emotionTag: emotion.value }))}
                        className={`p-3 rounded-lg border-2 transition-all ${
                          formData.emotionTag === emotion.value
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-2xl mb-1">{emotion.emoji}</div>
                        <div className={`text-xs ${emotion.color}`}>{emotion.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Story Body */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Story <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.body}
                    onChange={(e) => setFormData(prev => ({ ...prev, body: e.target.value }))}
                    placeholder="Share your journey, struggles, or moments of growth..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-64 resize-none"
                    maxLength={5000}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.body.length}/5000 characters
                  </p>
                </div>

                {/* Anonymous Option */}
                <div className="mb-6">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.isAnonymous}
                      onChange={(e) => setFormData(prev => ({ ...prev, isAnonymous: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">
                      Share anonymously (your name won't be shown)
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading || !formData.title.trim() || !formData.body.trim()}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Sharing...
                    </div>
                  ) : (
                    'Share My Story'
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Feed View */}
        {activeView === 'feed' && (
          <div>
            <div className="mb-6 text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">Community Stories</h2>
              <p className="text-lg text-gray-600">
                Real journeys of healing, growth, and hope from our community
              </p>
            </div>

            {isLoading && stories.length === 0 ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-3 text-gray-600">Loading stories...</p>
              </div>
            ) : stories.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📖</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No stories yet</h3>
                <p className="text-gray-600 mb-4">Be the first to share your journey</p>
                <button
                  onClick={() => setActiveView('share')}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Share Your Story
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {stories.map((story) => {
                  const emotion = formatEmotionTag(story.emotionTag);
                  return (
                    <div key={story.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                      {/* Story Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-gray-900 mb-2">{story.title}</h3>
                          <div className="flex items-center space-x-3 text-sm text-gray-500">
                            <span className={`flex items-center ${emotion.color}`}>
                              <span className="mr-1">{emotion.emoji}</span>
                              {emotion.label}
                            </span>
                            <span>•</span>
                            <span>{formatReadingTime(story.metadata?.readingTime || 1)}</span>
                            <span>•</span>
                            <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {story.isAnonymous && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                              Anonymous
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Story Content */}
                      <div className="prose max-w-none mb-4">
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {story.body}
                        </p>
                      </div>

                      {/* Story Actions */}
                      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <div className="flex items-center space-x-4">
                          <button
                            onClick={() => handleLikeStory(story.id)}
                            className="flex items-center space-x-1 text-gray-500 hover:text-red-500 transition-colors"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                            </svg>
                            <span className="text-sm">{story.likeCount || 0}</span>
                          </button>
                          <div className="flex items-center space-x-1 text-gray-500">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            <span className="text-sm">{story.viewCount || 0}</span>
                          </div>
                        </div>
                        <div className="text-xs text-gray-500">
                          Shared with {story.isAnonymous ? 'love' : 'courage'}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Load More */}
                {pagination.hasMore && (
                  <div className="text-center py-6">
                    <button
                      onClick={() => loadStories(pagination.page + 1)}
                      disabled={isLoading}
                      className="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-700 mr-2"></div>
                          Loading...
                        </div>
                      ) : (
                        'Load More Stories'
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* My Stories View */}
        {activeView === 'my-stories' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">My Stories</h2>
              <p className="text-gray-600">Your personal journey of healing and growth</p>
            </div>

            {isLoading && myStories.length === 0 ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-3 text-gray-600">Loading your stories...</p>
              </div>
            ) : myStories.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">✍️</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">You haven't shared any stories yet</h3>
                <p className="text-gray-600 mb-4">Start sharing your journey with others</p>
                <button
                  onClick={() => setActiveView('share')}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Share Your First Story
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {myStories.map((story) => {
                  const emotion = formatEmotionTag(story.emotionTag);
                  return (
                    <div key={story.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{story.title}</h3>
                          <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                            <span className={`flex items-center ${emotion.color}`}>
                              <span className="mr-1">{emotion.emoji}</span>
                              {emotion.label}
                            </span>
                            <span>•</span>
                            <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleDeleteStory(story.id)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <p className="text-gray-700 line-clamp-3 mb-3">
                        {story.body}
                      </p>

                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <div className="flex items-center space-x-4">
                          <span>{story.likeCount || 0} likes</span>
                          <span>{story.viewCount || 0} views</span>
                        </div>
                        <span>{story.isAnonymous ? 'Shared anonymously' : 'Shared with name'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StoriesPage;