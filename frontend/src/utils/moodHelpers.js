// Mood configuration and helpers
export const MOODS = [
  { value: 'happy', emoji: '😊', label: 'Happy', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'sad', emoji: '😢', label: 'Sad', color: 'bg-blue-100 text-blue-800' },
  { value: 'anxious', emoji: '😰', label: 'Anxious', color: 'bg-purple-100 text-purple-800' },
  { value: 'angry', emoji: '😠', label: 'Angry', color: 'bg-red-100 text-red-800' },
  { value: 'confused', emoji: '😕', label: 'Confused', color: 'bg-gray-100 text-gray-800' },
  { value: 'neutral', emoji: '😐', label: 'Neutral', color: 'bg-gray-100 text-gray-800' },
  { value: 'excited', emoji: '🤗', label: 'Excited', color: 'bg-pink-100 text-pink-800' },
  { value: 'tired', emoji: '😴', label: 'Tired', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'stressed', emoji: '😣', label: 'Stressed', color: 'bg-orange-100 text-orange-800' },
  { value: 'hopeful', emoji: '🌟', label: 'Hopeful', color: 'bg-green-100 text-green-800' },
  { value: 'grateful', emoji: '🙏', label: 'Grateful', color: 'bg-teal-100 text-teal-800' },
  { value: 'lonely', emoji: '🔵', label: 'Lonely', color: 'bg-cyan-100 text-cyan-800' }
];

export const INTENSITY_LABELS = {
  1: 'Very Low',
  2: 'Low',
  3: 'Low-Moderate',
  4: 'Moderate',
  5: 'Moderate',
  6: 'Moderate-High',
  7: 'High',
  8: 'High',
  9: 'Very High',
  10: 'Extreme'
};

export const getMoodByValue = (value) => {
  return MOODS.find(mood => mood.value === value) || MOODS[5]; // Default to neutral
};

export const formatMoodHistory = (moods) => {
  if (!moods || !moods.length) return [];

  return moods.map(mood => {
    const primaryMood = getMoodByValue(mood.moodPrimary);
    const secondaryMood = mood.moodSecondary ? getMoodByValue(mood.moodSecondary) : null;

    return {
      id: mood.id,
      date: new Date(mood.createdAt),
      primary: primaryMood,
      secondary: secondaryMood,
      intensity: mood.moodIntensity,
      intensityLabel: INTENSITY_LABELS[mood.moodIntensity],
      thoughts: mood.thoughtsText,
      // Add more fields as needed
    };
  }).reverse(); // Show newest first
};

export const getMoodStats = (moods) => {
  if (!moods || !moods.length) return null;

  const recentMoods = moods.slice(0, 7); // Last 7 entries
  const avgIntensity = recentMoods.reduce((sum, mood) => sum + mood.moodIntensity, 0) / recentMoods.length;

  const moodCounts = recentMoods.reduce((counts, mood) => {
    counts[mood.moodPrimary] = (counts[mood.moodPrimary] || 0) + 1;
    return counts;
  }, {});

  const mostFrequentMood = Object.entries(moodCounts)
    .sort(([,a], [,b]) => b - a)[0]?.[0];

  return {
    avgIntensity: Math.round(avgIntensity * 10) / 10,
    mostFrequentMood: getMoodByValue(mostFrequentMood),
    totalEntries: moods.length,
    streak: calculateStreak(moods)
  };
};

export const calculateStreak = (moods) => {
  if (!moods || !moods.length) return 0;

  let streak = 0;
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  const sortedMoods = moods.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Check if most recent entry is today or yesterday
  const mostRecent = new Date(sortedMoods[0].createdAt).toDateString();
  if (mostRecent === today || mostRecent === yesterday) {
    streak = 1;

    // Count consecutive days
    for (let i = 1; i < sortedMoods.length; i++) {
      const currentDate = new Date(sortedMoods[i-1].createdAt);
      const prevDate = new Date(sortedMoods[i].createdAt);
      const dayDiff = Math.floor((currentDate - prevDate) / 86400000);

      if (dayDiff === 1) {
        streak++;
      } else {
        break;
      }
    }
  }

  return streak;
};