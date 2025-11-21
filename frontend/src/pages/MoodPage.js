import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { MOODS, INTENSITY_LABELS, getMoodByValue, formatMoodHistory, getMoodStats } from '../utils/moodHelpers';

const MoodPage = () => {
  const [selectedMood, setSelectedMood] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [thoughts, setThoughts] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [moodHistory, setMoodHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [moodStats, setMoodStats] = useState(null);

  useEffect(() => {
    loadMoodHistory();
  }, []);

  const loadMoodHistory = async () => {
    try {
      const response = await api.mood.getHistory(30);
      if (response.success) {
        const formattedHistory = formatMoodHistory(response.data.moods);
        setMoodHistory(formattedHistory);
        setMoodStats(getMoodStats(response.data.moods));
      }
    } catch (error) {
      console.error('Error loading mood history:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedMood) {
      alert('Please select a mood');
      return;
    }

    setIsLoading(true);

    try {
      const moodData = {
        mood: {
          primary: selectedMood,
          intensity: intensity
        },
        thoughtsText: thoughts.trim() || null,
        context: {
          triggers: [],
          activities: [],
          people: [],
          location: null,
          weather: null,
          timeOfDay: new Date().getHours() < 12 ? 'morning' :
                   new Date().getHours() < 17 ? 'afternoon' : 'evening'
        }
      };

      const response = await api.mood.addEntry(moodData);

      if (response.success) {
        // Reset form
        setSelectedMood('');
        setIntensity(5);
        setThoughts('');

        // Reload history
        await loadMoodHistory();

        alert('Mood entry added successfully!');
      }
    } catch (error) {
      console.error('Error saving mood:', error);
      alert('Failed to save mood entry. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          How are you feeling today?
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Track your mood and emotional patterns to better understand yourself.
        </p>

        {/* Mood Stats */}
        {moodStats && (
          <div className="mt-6 flex justify-center gap-8 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{moodStats.avgIntensity}/10</div>
              <div className="text-gray-600">Avg Intensity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl">{moodStats.mostFrequentMood?.emoji}</div>
              <div className="text-gray-600">Most Frequent</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{moodStats.streak}</div>
              <div className="text-gray-600">Day Streak 🔥</div>
            </div>
          </div>
        )}
      </div>

      {/* Mood Entry Form */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Mood Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-4">
              How are you feeling?
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {MOODS.map((mood) => (
                <button
                  key={mood.value}
                  type="button"
                  onClick={() => setSelectedMood(mood.value)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    selectedMood === mood.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{mood.emoji}</div>
                  <div className="text-xs">{mood.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Intensity Slider */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Intensity Level: {INTENSITY_LABELS[intensity]} ({intensity})
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={intensity}
              onChange={(e) => setIntensity(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-1">
              <span>Very Low</span>
              <span>Extreme</span>
            </div>
          </div>

          {/* Thoughts */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Optional: Share your thoughts (this is private and encrypted)
            </label>
            <textarea
              value={thoughts}
              onChange={(e) => setThoughts(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="What's on your mind? (Optional)"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || !selectedMood}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Saving...' : 'Log Mood'}
          </button>
        </form>
      </div>

      {/* Mood History */}
      {moodHistory.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Recent Mood History</h2>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="text-blue-600 hover:text-blue-700 text-sm"
            >
              {showHistory ? 'Hide' : 'Show'} History
            </button>
          </div>

          {showHistory && (
            <div className="space-y-3">
              {moodHistory.slice(0, 10).map((mood) => (
                <div key={mood.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="text-2xl">{mood.primary.emoji}</div>
                    <div>
                      <div className="font-medium capitalize">{mood.primary.label}</div>
                      <div className="text-sm text-gray-600">
                        {mood.intensityLabel} • {new Date(mood.date).toLocaleDateString()}
                      </div>
                      {mood.thoughts && (
                        <div className="text-sm text-gray-700 mt-1 line-clamp-2">
                          "{mood.thoughts}"
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold">{mood.intensity}/10</div>
                    {mood.secondary && (
                      <div className="text-lg">{mood.secondary.emoji}</div>
                    )}
                  </div>
                </div>
              ))}

              {moodHistory.length > 10 && (
                <div className="text-center text-sm text-gray-600 pt-2">
                  Showing 10 most recent entries of {moodHistory.length} total
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MoodPage;