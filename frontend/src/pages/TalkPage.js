import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import socketService from '../services/socket';
import CircleCard from '../components/CircleCard';
import CircleChat from '../components/CircleChat';
import CrisisModal from '../components/CrisisModal';
import { useAuthStore } from '../store/authStore';

const TalkPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, token } = useAuthStore();

  const [activeView, setActiveView] = useState('discover'); // 'discover' | 'chat'
  const [suggestedCircles, setSuggestedCircles] = useState([]);
  const [activeCircle, setActiveCircle] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  const [crisisData, setCrisisData] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (token) {
      socketService.connect(token);
      if (user) {
        socketService.joinUserRoom(user.anonymousId);
      }
    }

    loadSuggestedCircles();
    setupSocketListeners();

    return () => {
      socketService.leaveUserRoom(user?.anonymousId);
      socketService.disconnect();
    };
  }, [isAuthenticated, token, user]);

  const setupSocketListeners = () => {
    // Listen for crisis detection
    socketService.on('crisis_detected', (data) => {
      setCrisisData(data);
      setShowCrisisModal(true);
    });

    // Listen for moderator alerts
    socketService.on('moderator_alert', (data) => {
      // Show subtle notification
      console.log('Moderator alert:', data);
    });
  };

  const loadSuggestedCircles = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Get user's tags from profile or mock them for now
      const userTags = getUserTags(); // This would come from user profile

      const response = await api.circles.getSuggested(userTags);

      if (response.success) {
        setSuggestedCircles(response.data.circles);
      } else {
        setError('Failed to load suggested circles');
      }
    } catch (error) {
      console.error('Error loading circles:', error);
      setError('Server error loading circles');
    } finally {
      setIsLoading(false);
    }
  };

  const getUserTags = () => {
    // Mock user tags - in real app, this would come from Phase 1 questionnaire
    return ['anxiety', 'stress', 'work-life balance'];
  };

  const handleJoinCircle = async (circleId) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await api.circles.join(circleId);

      if (response.success) {
        setActiveCircle(response.data.circle);
        setActiveView('chat');

        // Join Socket.io room for this circle
        socketService.joinCircle(circleId);
      } else {
        setError(response.message || 'Failed to join circle');
      }
    } catch (error) {
      console.error('Error joining circle:', error);
      setError('Server error joining circle');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCircle = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const userTags = getUserTags();
      const response = await api.circles.create(userTags);

      if (response.success) {
        setActiveCircle(response.data.circle);
        setActiveView('chat');

        // Join Socket.io room for this circle
        socketService.joinCircle(response.data.circle.id);
      } else {
        setError(response.message || 'Failed to create circle');
      }
    } catch (error) {
      console.error('Error creating circle:', error);
      setError('Server error creating circle');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeaveChat = () => {
    if (activeCircle) {
      socketService.leaveCircle(activeCircle.id);
    }
    setActiveCircle(null);
    setActiveView('discover');
  };

  const handleCrisisModalClose = () => {
    setShowCrisisModal(false);
    setCrisisData(null);
  };

  const handleGetHelp = () => {
    navigate('/hotlines');
  };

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
              <h1 className="text-2xl font-bold text-gray-900">Mann Ki Baat</h1>
            </div>

            {/* View Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveView('discover')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeView === 'discover'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Find Circles
              </button>
              <button
                onClick={() => activeCircle && setActiveView('chat')}
                disabled={!activeCircle}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeView === 'chat'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed'
                }`}
              >
                My Circle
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

        {/* Discover View */}
        {activeView === 'discover' && (
          <div>
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">
                Find Your Support Circle
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Connect with others who understand what you're going through.
                Our AI-powered matching will place you in a small, supportive group.
              </p>
            </div>

            {/* Create New Circle Button */}
            <div className="text-center mb-8">
              <button
                onClick={handleCreateCircle}
                disabled={isLoading}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </div>
                ) : (
                  'Create New Circle'
                )}
              </button>
            </div>

            {/* Suggested Circles */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Suggested Circles for You</h3>

              {isLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-3 text-gray-600">Finding circles for you...</p>
                </div>
              ) : suggestedCircles.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <p className="text-gray-600">No circles available right now.</p>
                  <p className="text-sm text-gray-500 mt-1">Try creating a new circle!</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {suggestedCircles.map((circle) => (
                    <CircleCard
                      key={circle.id}
                      circle={circle}
                      onJoin={handleJoinCircle}
                      isLoading={isLoading}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Chat View */}
        {activeView === 'chat' && activeCircle && (
          <CircleChat
            circle={activeCircle}
            onLeave={handleLeaveChat}
          />
        )}
      </div>

      {/* Crisis Modal */}
      {showCrisisModal && crisisData && (
        <CrisisModal
          data={crisisData}
          onClose={handleCrisisModalClose}
          onGetHelp={handleGetHelp}
        />
      )}
    </div>
  );
};

export default TalkPage;