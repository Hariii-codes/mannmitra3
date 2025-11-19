import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HeartIcon,
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  FaceSmileIcon,
  ShieldCheckIcon,
  ClockIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

const HomePage = () => {
  const features = [
    {
      icon: ChatBubbleLeftRightIcon,
      title: 'Anonymous Chat',
      description: 'Talk freely with our AI companion or join support groups',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      link: '/chat'
    },
    {
      icon: FaceSmileIcon,
      title: 'Mood Tracking',
      description: 'Track your emotional journey and identify patterns',
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      link: '/mood'
    },
    {
      icon: UserGroupIcon,
      title: 'Support Circles',
      description: 'Connect with others who understand what you\'re going through',
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      link: '/circles'
    },
    {
      icon: ShieldCheckIcon,
      title: '100% Private',
      description: 'Your identity is always protected with end-to-end encryption',
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100'
    }
  ];

  const stats = [
    { number: '10K+', label: 'Active Users' },
    { number: '24/7', label: 'Support Available' },
    { number: '12+', label: 'Indian Languages' },
    { number: '100%', label: 'Anonymous & Free' }
  ];

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-center mb-6">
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
              className="w-24 h-24 bg-gradient-mood rounded-2xl flex items-center justify-center shadow-lg"
            >
              <HeartIcon className="w-12 h-12 text-white" />
            </motion.div>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Welcome to{' '}
            <span className="text-transparent bg-clip-text bg-gradient-mood">
              MannMitra
            </span>
          </h1>

          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Your anonymous companion for emotional wellness. Talk, share, and heal in a safe,
            supportive space designed for you.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/chat"
              className="btn-primary btn-lg"
            >
              <ChatBubbleLeftRightIcon className="w-5 h-5 mr-2" />
              Start Chatting
            </Link>
            <Link
              to="/mood"
              className="btn-outline btn-lg"
            >
              <FaceSmileIcon className="w-5 h-5 mr-2" />
              Check In
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Stats Section */}
      <section className="py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="text-center"
            >
              <div className="text-3xl font-bold text-primary-600 mb-1">
                {stat.number}
              </div>
              <div className="text-gray-600">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Everything You Need for Emotional Wellness
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Our platform is designed to provide comprehensive support while maintaining complete privacy.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="card-hover p-6 text-center"
            >
              <div className={`w-12 h-12 ${feature.bgColor} rounded-lg flex items-center justify-center mx-auto mb-4`}>
                <feature.icon className={`w-6 h-6 ${feature.color}`} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600 mb-4">
                {feature.description}
              </p>
              {feature.link && (
                <Link
                  to={feature.link}
                  className="text-primary-600 hover:text-primary-700 font-medium text-sm"
                >
                  Get Started →
                </Link>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="py-8">
        <div className="bg-gradient-mooth rounded-2xl p-8 text-white text-center">
          <SparklesIcon className="w-12 h-12 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-4">
            How are you feeling today?
          </h2>
          <p className="mb-6 opacity-90">
            Taking a moment to check in with yourself is the first step toward emotional wellness.
          </p>
          <Link
            to="/mood"
            className="inline-flex items-center px-6 py-3 bg-white text-primary-600 rounded-lg font-medium hover:bg-gray-100 transition-colors"
          >
            <FaceSmileIcon className="w-5 h-5 mr-2" />
            Quick Mood Check-in
          </Link>
        </div>
      </section>

      {/* Safety Message */}
      <section className="py-8 text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-2xl mx-auto">
          <div className="flex items-center justify-center space-x-2 text-red-600 mb-2">
            <ClockIcon className="w-5 h-5" />
            <span className="font-semibold">Need Immediate Help?</span>
          </div>
          <p className="text-gray-700 mb-4">
            If you're in crisis or need immediate support, please reach out to our 24/7 helpline.
          </p>
          <Link
            to="/help"
            className="btn-danger"
          >
            Get Help Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;