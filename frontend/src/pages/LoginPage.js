import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { HeartIcon, CheckCircleIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { useAuthStore } from '../store/authStore';

const LoginPage = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    deviceId: '',
    preferredLanguage: 'en',
    ageGroup: '',
    region: '',
    consentGiven: false,
    fcmToken: null
  });

  const navigate = useNavigate();
  const { setUser } = useAuthStore();

  // Generate device ID on component mount
  React.useEffect(() => {
    const deviceId = 'device_' + Math.random().toString(36).substr(2, 9) + Date.now();
    setFormData(prev => ({ ...prev, deviceId }));
  }, []);

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिन्दी' },
    { code: 'bn', name: 'বাংলা' },
    { code: 'ta', name: 'தமிழ்' },
    { code: 'te', name: 'తెలుగు' },
    { code: 'mr', name: 'मराठी' },
    { code: 'gu', name: 'ગુજરાતી' },
    { code: 'kn', name: 'ಕನ್ನಡ' },
    { code: 'ml', name: 'മലയാളം' },
    { code: 'pa', name: 'ਪੰਜਾਬੀ' },
    { code: 'ur', name: 'اردو' }
  ];

  const ageGroups = [
    { value: '13-17', label: '13-17 years' },
    { value: '18-24', label: '18-24 years' },
    { value: '25-34', label: '25-34 years' },
    { value: '35-44', label: '35-44 years' },
    { value: '45-54', label: '45-54 years' },
    { value: '55+', label: '55+ years' }
  ];

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.consentGiven) {
      toast.error('Please accept the terms and privacy policy to continue');
      return;
    }

    setIsLoading(true);

    try {
      console.log('🔗 Making registration request...');
      const apiUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:5003/api'}/auth/register`;
      console.log('🌐 Full URL:', apiUrl);
      console.log('📤 Form data:', formData);

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setUser(data.data.user, data.data.token);
        toast.success(`Welcome to MannMitra, ${data.data.user.displayName}!`);
        navigate('/');
      } else {
        toast.error(data.message || 'Registration failed');
      }
    } catch (error) {
      console.error('❌ Registration error:', error);
      console.error('❌ Error details:', error.message);
      toast.error(`Network error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/auth/guest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ language: 'en' }),
      });

      const data = await response.json();

      if (data.success) {
        setUser(data.data.user, data.data.token);
        toast.success('Welcome to MannMitra!');
        navigate('/');
      } else {
        toast.error(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-mooth flex items-center justify-center py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-md w-full space-y-8"
      >
        {/* Header */}
        <div className="text-center">
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
              rotate: [0, 5, -5, 0],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg"
          >
            <HeartIcon className="w-8 h-8 text-primary-600" />
          </motion.div>

          <h2 className="text-3xl font-bold text-white">
            Welcome to MannMitra
          </h2>
          <p className="text-white/80 mt-2">
            Your anonymous companion for emotional wellness
          </p>
        </div>

        {/* Quick Login Option */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
          <div className="text-center mb-4">
            <h3 className="text-lg font-semibold text-white mb-2">
              Quick Start
            </h3>
            <p className="text-white/70 text-sm">
              Try MannMitra instantly with a guest account
            </p>
          </div>

          <button
            onClick={handleQuickLogin}
            disabled={isLoading}
            className="w-full btn bg-white text-primary-600 hover:bg-gray-50 btn-lg font-medium"
          >
            {isLoading ? 'Starting...' : 'Start as Guest'}
          </button>
        </div>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/20"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-gradient-mooth text-white/70">
              or create an anonymous account
            </span>
          </div>
        </div>

        {/* Registration Form */}
        <motion.div
          className="bg-white rounded-lg shadow-lg p-6"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.3 }}
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Language Selection */}
            <div>
              <label htmlFor="preferredLanguage" className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Language
              </label>
              <select
                id="preferredLanguage"
                name="preferredLanguage"
                value={formData.preferredLanguage}
                onChange={handleInputChange}
                className="input"
                required
              >
                {languages.map(lang => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Age Group */}
            <div>
              <label htmlFor="ageGroup" className="block text-sm font-medium text-gray-700 mb-2">
                Age Group (Optional)
              </label>
              <select
                id="ageGroup"
                name="ageGroup"
                value={formData.ageGroup}
                onChange={handleInputChange}
                className="input"
              >
                <option value="">Prefer not to say</option>
                {ageGroups.map(group => (
                  <option key={group.value} value={group.value}>
                    {group.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Region */}
            <div>
              <label htmlFor="region" className="block text-sm font-medium text-gray-700 mb-2">
                Region (Optional)
              </label>
              <input
                type="text"
                id="region"
                name="region"
                value={formData.region}
                onChange={handleInputChange}
                placeholder="e.g., Delhi, Maharashtra"
                className="input"
              />
            </div>

            {/* Privacy and Consent */}
            <div className="space-y-3">
              <label className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  name="consentGiven"
                  checked={formData.consentGiven}
                  onChange={handleInputChange}
                  className="mt-1 h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  required
                />
                <div className="text-sm text-gray-600">
                  I agree to the{' '}
                  <a href="#" className="text-primary-600 hover:text-primary-700">
                    Terms of Service
                  </a>
                  {' '}and{' '}
                  <a href="#" className="text-primary-600 hover:text-primary-700">
                    Privacy Policy
                  </a>
                  {' '}and understand that MannMitra is not a substitute for professional medical care.
                </div>
              </label>
            </div>

            {/* Privacy Notice */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <ShieldCheckIcon className="w-5 h-5 text-green-600 mt-0.5" />
                <div className="text-sm text-green-800">
                  <strong>Your Privacy is Protected:</strong>
                  <ul className="mt-1 space-y-1">
                    <li>• 100% Anonymous - No personal data required</li>
                    <li>• End-to-end encrypted conversations</li>
                    <li>• Your data is never sold or shared</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !formData.consentGiven}
              className="w-full btn-primary btn-lg"
            >
              {isLoading ? 'Creating Account...' : 'Create Anonymous Account'}
            </button>
          </form>
        </motion.div>

        {/* Emergency Help */}
        <div className="text-center">
          <p className="text-white/70 text-sm mb-2">
            Need immediate help?
          </p>
          <Link
            to="/help"
            className="text-white font-medium hover:text-white/80 transition-colors"
          >
            Get Emergency Support →
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;