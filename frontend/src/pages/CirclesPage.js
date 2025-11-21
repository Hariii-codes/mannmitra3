import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatInterface from '../components/ChatInterface';
import api from '../services/api';
import socketService from '../services/socket';

const CirclesPage = () => {
  const [circles, setCircles] = useState([]);
  const [joinedCircles, setJoinedCircles] = useState([]);
  const [activeCircleChat, setActiveCircleChat] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadCircles();
  }, []);

  const loadCircles = async () => {
    try {
      const response = await api.circles.getAvailable();
      if (response.success) {
        setCircles(response.data.circles || []);
      }
    } catch (error) {
      console.error('Error loading circles:', error);
    }
  };

  const joinCircle = async (circleId) => {
    setIsLoading(true);

    try {
      const response = await api.circles.join(circleId);

      if (response.success) {
        const { circle, chatId } = response.data;
        setJoinedCircles(prev => [...prev, { ...circle, chatId }]);
        setCircles(prev => prev.filter(c => c.id !== circleId));

        // Join circle chat
        setActiveCircleChat({
          circle,
          chatId
        });

        // Join socket room for circle
        socketService.joinCircle(circleId);

        alert(`Successfully joined ${circle.name}!`);
      }
    } catch (error) {
      console.error('Error joining circle:', error);
      alert('Failed to join circle. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const openCircleChat = (circleData) => {
    setActiveCircleChat(circleData);
    socketService.joinCircle(circleData.circle.id);
  };

  const leaveCircleChat = () => {
    if (activeCircleChat) {
      socketService.leaveCircle(activeCircleChat.circle.id);
    }
    setActiveCircleChat(null);
  };

  if (activeCircleChat) {
    return (
      <div className="h-full">
        <ChatInterface
          chatId={activeCircleChat.chatId}
          chatType="circle"
          onBack={leaveCircleChat}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Support Circles
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Connect with others who understand what you're going through in safe, anonymous support groups.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Available Circles */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">Available Circles</h2>

          {circles.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
              <div className="text-4xl mb-2">👥</div>
              <p className="text-gray-600">No available circles at the moment. Check back soon!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {circles.map((circle) => (
                <div key={circle.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{circle.name}</h3>
                      <p className="text-gray-600 text-sm mt-1">{circle.description}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-500">
                        {circle.currentMembers || 0}/{circle.maxMembers || 50}
                      </div>
                      <div className="text-xs text-gray-400">members</div>
                    </div>
                  </div>

                  {/* Circle Type Badge */}
                  <div className="mb-4">
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                      circle.type === 'general' ? 'bg-blue-100 text-blue-800' :
                      circle.type === 'anxiety' ? 'bg-purple-100 text-purple-800' :
                      circle.type === 'students' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {circle.type || 'general'}
                    </span>
                  </div>

                  {/* Guidelines */}
                  {circle.guidelines && circle.guidelines.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Community Guidelines:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {circle.guidelines.slice(0, 3).map((guideline, index) => (
                          <li key={index} className="flex items-center space-x-2">
                            <span className="text-green-500">•</span>
                            <span>{guideline}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    onClick={() => joinCircle(circle.id)}
                    disabled={isLoading}
                    className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {isLoading ? 'Joining...' : 'Join Circle'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Joined Circles */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">Your Circles</h2>

          {joinedCircles.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
              <div className="text-4xl mb-2">🔗</div>
              <p className="text-gray-600">You haven't joined any circles yet.</p>
              <p className="text-sm text-gray-500 mt-2">Join a circle from the available options to start connecting with others.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {joinedCircles.map((circleData) => (
                <div key={circleData.id} className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{circleData.name}</h3>
                      <p className="text-gray-600 text-sm mt-1">{circleData.description}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm text-gray-600">Active</span>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <button
                      onClick={() => openCircleChat(circleData)}
                      className="flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      Open Chat
                    </button>
                    <button
                      onClick={() => window.location.href = '/circles'}
                      className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Circle Info
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Help Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">How Support Circles Work</h3>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-blue-600 font-semibold">1.</span>
              <span className="font-medium">Join Anonymous</span>
            </div>
            <p className="text-gray-600">All circles are completely anonymous. Your real identity is never shared.</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-blue-600 font-semibold">2.</span>
              <span className="font-medium">Share & Support</span>
            </div>
            <p className="text-gray-600">Share your experiences and support others who are going through similar challenges.</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-blue-600 font-semibold">3.</span>
              <span className="font-medium">Stay Connected</span>
            </div>
            <p className="text-gray-600">Build meaningful connections and access ongoing support whenever you need it.</p>
          </div>
        </div>
      </div>

      {/* Safety Notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
        <p className="text-sm text-gray-700">
          <span className="font-semibold">Important:</span> Support circles are for peer support only and not a substitute for professional mental health care. If you're in crisis, please seek immediate professional help or contact emergency services.
        </p>
      </div>
    </div>
  );
};

export default CirclesPage;