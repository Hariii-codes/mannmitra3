import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import socketService from '../services/socket';
import { useAuthStore } from '../store/authStore';

const HotlinesPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const [activeTab, setActiveTab] = useState('crisis');
  const [hotlines, setHotlines] = useState([]);
  const [therapists, setTherapists] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [subscriptionStatus, setSubscriptionStatus] = useState({
    isValid: true,
    type: 'free_trial',
    daysRemaining: 30
  });
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTherapist, setSelectedTherapist] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (user) {
      socketService.connect(user.token);
      socketService.joinUserRoom(user.anonymousId);
    }

    loadEmergencyContacts();
    loadHotlines();
    loadTherapists();
    checkSubscriptionStatus();

    return () => {
      socketService.leaveUserRoom(user?.anonymousId);
      socketService.disconnect();
    };
  }, [isAuthenticated, user]);

  const loadEmergencyContacts = async () => {
    try {
      const response = await api.hotlines.getEmergency();
      if (response.success) {
        setEmergencyContacts(response.data.contacts);
      }
    } catch (error) {
      console.error('Error loading emergency contacts:', error);
    }
  };

  const loadHotlines = async () => {
    setIsLoading(true);
    try {
      const response = await api.hotlines.getHotlines({ type: 'all' });
      if (response.success) {
        // Flatten all contact types
        const allContacts = [
          ...(response.data.crisis || []),
          ...(response.data.therapy || []),
          ...(response.data.support || [])
        ];
        setHotlines(allContacts);
      }
    } catch (error) {
      console.error('Error loading hotlines:', error);
      setError('Failed to load resources');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTherapists = async () => {
    try {
      const response = await api.therapists.getAvailable({
        limit: 10
      });
      if (response.success) {
        setTherapists(response.data.therapists);
      }
    } catch (error) {
      console.error('Error loading therapists:', error);
    }
  };

  const checkSubscriptionStatus = async () => {
    try {
      // In a real app, this would be fetched from the backend
      // For now, simulate subscription status
      if (user?.subscriptionStart) {
        const now = new Date();
        const subscriptionStart = new Date(user.subscriptionStart);
        const thirtyDaysFromStart = new Date(subscriptionStart.getTime() + 30 * 24 * 60 * 60 * 1000);

        if (now <= thirtyDaysFromStart) {
          const daysRemaining = Math.ceil((thirtyDaysFromStart - now) / (24 * 60 * 60 * 1000));
          setSubscriptionStatus({
            isValid: true,
            type: 'free_trial',
            daysRemaining
          });
        } else {
          setSubscriptionStatus({
            isValid: false,
            type: 'expired',
            daysRemaining: 0
          });
        }
      } else {
        setSubscriptionStatus({
          isValid: true,
          type: 'free_trial',
          daysRemaining: 30
        });
      }
    } catch (error) {
      console.error('Error checking subscription:', error);
    }
  };

  const handleCallHelpline = (phone) => {
    window.open(`tel:${phone}`);
  };

  const handleChatWhatsApp = (whatsapp) => {
    if (whatsapp) {
      window.open(`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`, '_blank');
    }
  };

  const handleOpenWebsite = (website) => {
    if (website) {
      window.open(website, '_blank');
    }
  };

  const handleBookTherapist = (therapist) => {
    if (!subscriptionStatus.isValid) {
      setShowBookingModal(true);
      setSelectedTherapist(therapist);
      return;
    }

    // Navigate to therapist booking page
    navigate(`/therapists/${therapist.id}/book`);
  };

  const filteredHotlines = hotlines.filter(contact =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getContactIcon = (type) => {
    switch (type) {
      case 'crisis':
        return '🆘';
      case 'therapy':
        return '🧑‍⚕️';
      case 'support':
        return '🤝';
      case 'emergency':
        return '🚨';
      default:
        return '📞';
    }
  };

  const getContactColor = (type) => {
    switch (type) {
      case 'crisis':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'therapy':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'support':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'emergency':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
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
        <div className="max-w-6xl mx-auto px-4 py-4">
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
              <h1 className="text-2xl font-bold text-gray-900">Get Help</h1>
            </div>

            {/* Subscription Status */}
            <div className="flex items-center space-x-4">
              {subscriptionStatus.type === 'free_trial' && (
                <div className="flex items-center space-x-2 text-sm text-green-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{subscriptionStatus.daysRemaining} days free trial</span>
                </div>
              )}

              {subscriptionStatus.type === 'expired' && (
                <div className="flex items-center space-x-2 text-sm text-red-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Free trial ended</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Banner */}
      <div className="bg-red-50 border-b border-red-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-red-600 text-lg">🚨</span>
              <div>
                <h3 className="font-semibold text-red-900">Need Immediate Help?</h3>
                <p className="text-red-700 text-sm">Call emergency services 112 or use the crisis helplines below</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-2xl mx-auto">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for resources, therapists, or specific help..."
              className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="absolute left-4 top-3.5 text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 mb-8 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('crisis')}
            className={`pb-4 px-6 font-medium transition-colors border-b-2 ${
              activeTab === 'crisis'
                ? 'text-red-600 border-red-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            Emergency Crisis
          </button>
          <button
            onClick={() => setActiveTab('therapists')}
            className={`pb-4 px-6 font-medium transition-colors border-b-2 ${
              activeTab === 'therapists'
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            Therapists
          </button>
          <button
            onClick={() => setActiveTab('hotlines')}
            className={`pb-4 px-6 font-medium transition-colors border-b-2 ${
              activeTab === 'hotlines'
                ? 'text-green-600 border-green-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            Support Resources
          </button>
        </div>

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

        {/* Emergency Crisis Tab */}
        {activeTab === 'crisis' && (
          <div>
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Emergency Crisis Support</h2>
              <p className="text-lg text-gray-600">24/7 helplines for immediate mental health support</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {emergencyContacts.map((contact, index) => (
                <div
                  key={contact.id || index}
                  className="bg-white rounded-lg shadow-sm border border-red-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">🆘</span>
                      <div>
                        <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                        <p className="text-sm text-gray-600">{contact.availability}</p>
                      </div>
                    </div>
                    {contact.isVerified && (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                        Verified
                      </span>
                    )}
                  </div>

                  <p className="text-gray-700 text-sm mb-4">{contact.description}</p>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleCallHelpline(contact.phone)}
                      className="flex items-center space-x-1 px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 2.493A1 1 0 018.858 2.362l1.989 2.512a1 1 0 00.707.293l4.95 4.95a2 2 0 002.828 0l4.95-4.95a1 1 0 00.707-.293l2.512-1.989a1 1 0 00.362-1.858L17.284 6.284A1 1 0 0016 8.28V5a2 2 0 00-2-2z" />
                      </svg>
                      <span>{contact.phone}</span>
                    </button>

                    {contact.is247 && (
                      <span className="px-3 py-2 bg-orange-100 text-orange-700 text-xs rounded-full">
                        24/7
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Therapists Tab */}
        {activeTab === 'therapists' && (
          <div>
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Professional Therapists</h2>
              <p className="text-lg text-gray-600">
                Connect with licensed mental health professionals
                {!subscriptionStatus.isValid && (
                  <span className="block mt-2 text-red-600 font-medium">
                    ⚠️ Free trial has ended. Subscribe to continue booking.
                  </span>
                )}
              </p>
            </div>

            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-3 text-gray-600">Loading therapists...</p>
              </div>
            ) : therapists.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🧑‍⚕️</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No therapists available</h3>
                <p className="text-gray-600">Check back later for available therapists</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {therapists.map((therapist) => (
                  <div
                    key={therapist.id}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-lg">{therapist.name}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          {therapist.verificationStatus === 'verified' && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                              Verified
                            </span>
                          )}
                          <span className="text-sm text-gray-500">{therapist.experience} experience</span>
                        </div>
                      </div>
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <svg
                            key={i}
                            className={`w-4 h-4 ${i < Math.floor(therapist.rating) ? 'text-yellow-400' : 'text-gray-300'}`}
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838.197-2.071.381a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838.197-2.071.381a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838.197-2.071.381a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838.197-2.071.381a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838.197-2.071.381a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838.197-2.071.381a1 1 0 00.95.69h3.462z" />
                          </svg>
                        ))}
                        <span className="text-sm text-gray-600 ml-1">({therapist.rating})</span>
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="text-gray-700 text-sm line-clamp-3">{therapist.bio}</p>
                    </div>

                    <div className="flex flex-wrap gap-1 mb-4">
                      {therapist.specialization?.slice(0, 3).map((spec, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                      <span>{therapist.languages?.join(', ')}</span>
                      <span>{therapist.totalSessions} sessions</span>
                    </div>

                    <button
                      onClick={() => handleBookTherapist(therapist)}
                      disabled={!subscriptionStatus.isValid}
                      className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                        subscriptionStatus.isValid
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {subscriptionStatus.isValid ? 'Book Session' : 'Subscribe Required'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Support Resources Tab */}
        {activeTab === 'hotlines' && (
          <div>
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Support Resources</h2>
              <p className="text-lg text-gray-600">Additional helplines and support services</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredHotlines.map((contact) => (
                <div
                  key={contact.id}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getContactIcon(contact.type)}</span>
                      <div>
                        <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                        <p className="text-sm text-gray-600 capitalize">{contact.type}</p>
                      </div>
                    </div>
                    {contact.isVerified && (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                        Verified
                      </span>
                    )}
                  </div>

                  <p className="text-gray-700 text-sm mb-4 line-clamp-2">{contact.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {contact.phone && (
                      <button
                        onClick={() => handleCallHelpline(contact.phone)}
                        className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 2.493A1 1 0 018.858 2.362l1.989 2.512a1 1 0 00.707.293l4.95 4.95a2 2 0 002.828 0l4.95-4.95a1 1 0 00.707-.293l2.512-1.989a1 1 0 00.362-1.858L17.284 6.284A1 1 0 0016 8.28V5a2 2 0 00-2-2z" />
                        </svg>
                        <span>{contact.phone}</span>
                      </button>
                    )}

                    {contact.whatsapp && (
                      <button
                        onClick={() => handleChatWhatsApp(contact.whatsapp)}
                        className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.23-1.115l-.97-.548c-.716-.386-1.6-.197-2.96.698c-.3-.151-.604-.197-.904-.053l-2.184.447c-1.274.241-2.514.636-3.698 1.155-.353.225-.725.45-1.08.397-.357-.083-.75-.18-1.08-.398L4.28 9.808c-.335.148-.698.236-1.08.397-.355.083-.723.053-1.08-.397-.972-.452-2.34-.196-3.59.654l-1.08.647c-.429.258-.974.506-1.59.658-.493.147-.99.286-1.48.55-.503.265-.97.447-1.389.598a4.49 4.49 0 00-1.649.721c-.498.162-.99.336-1.446.524-.457.188-.9.372-1.299.518-.617.197-1.179.49-1.604.853.234.365.546.844.352 1.477.329a4.47 4.47 0 002.95-.486c.716.302 1.47.524 2.228.698a4.47 4.47 0 001.836-.931c.297-.149.6-.197.904-.053l2.184-.447c1.274-.241 2.514-.636 3.698-1.155.353-.225.725-.45 1.08-.397.357-.083.75-.18 1.08-.398l2.184-.447c.993-.2 1.997-.4 2.992-.658z"/>
                        </svg>
                        <span>WhatsApp</span>
                      </button>
                    )}

                    {contact.website && (
                      <button
                        onClick={() => handleOpenWebsite(contact.website)}
                        className="flex items-center space-x-1 px-3 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        <span>Website</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Subscription Modal */}
      {showBookingModal && selectedTherapist && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⏰</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Free Trial Ended</h2>
              <p className="text-gray-600">
                Your free trial period has ended. Please subscribe to continue booking therapist sessions with {selectedTherapist.name}.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-blue-900 mb-2">Your benefits with subscription:</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Unlimited therapist bookings</li>
                <li>• Access to verified professionals</li>
                <li>• Flexible scheduling options</li>
                <li>• Priority support</li>
              </ul>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowBookingModal(false)}
                className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                Maybe Later
              </button>
              <button
                className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Subscribe Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HotlinesPage;