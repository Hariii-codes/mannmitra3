export const SPEECH_LANGUAGES = {
  'en': 'en-US',
  'hi': 'hi-IN',
  'bn': 'bn-IN',
  'ta': 'ta-IN',
  'te': 'te-IN',
  'mr': 'mr-IN',
  'gu': 'gu-IN',
  'kn': 'kn-IN',
  'ml': 'ml-IN',
  'pa': 'pa-IN',
  'ur': 'ur-IN'
};

export const getVoiceLanguage = (userLanguage) => {
  return SPEECH_LANGUAGES[userLanguage] || 'en-US';
};

export const formatTextForSpeech = (text) => {
  // Add pauses for better comprehension
  return text
    .replace(/\./g, '. ')
    .replace(/\?/g, '? ')
    .replace(/!/g, '! ')
    .replace(/\n/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const getOptimalSpeechSettings = (text) => {
  // Adjust speech rate based on text length
  const wordCount = text.split(' ').length;

  let rate = 0.9; // default rate
  if (wordCount > 30) {
    rate = 1.0; // slightly faster for longer texts
  } else if (wordCount < 10) {
    rate = 0.8; // slower for short texts
  }

  // Adjust pitch for empathetic responses
  let pitch = 1.0;
  const empatheticWords = ['understand', 'feel', 'sorry', 'care', 'support', 'help'];
  if (empatheticWords.some(word => text.toLowerCase().includes(word))) {
    pitch = 0.95; // slightly softer pitch
  }

  return { rate, pitch, volume: 0.8 };
};

export const checkSpeechSupport = () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SpeechSynthesis = window.speechSynthesis;

  return {
    recognition: !!SpeechRecognition,
    synthesis: !!SpeechSynthesis,
    supported: !!(SpeechRecognition && SpeechSynthesis)
  };
};

export const loadVoices = () => {
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }

    // Voices load asynchronously
    const voiceschanged = () => {
      const voices = window.speechSynthesis.getVoices();
      window.speechSynthesis.removeEventListener('voiceschanged', voiceschanged);
      resolve(voices);
    };

    window.speechSynthesis.addEventListener('voiceschanged', voiceschanged);
  });
};

export const getEmpatheticVoice = async (language = 'en') => {
  const voices = await loadVoices();

  // Prefer female voices for empathetic tone
  const femaleVoices = voices.filter(voice =>
    voice.name.includes('Female') ||
    voice.name.includes('Samantha') ||
    voice.name.includes('Karen') ||
    voice.name.includes('Monica') ||
    voice.name.includes('Karen') ||
    voice.name.includes('Moira') ||
    voice.lang.startsWith(language)
  );

  if (femaleVoices.length > 0) {
    return femaleVoices[0];
  }

  // Fallback to any voice that matches the language
  const languageVoices = voices.filter(voice =>
    voice.lang.startsWith(language)
  );

  if (languageVoices.length > 0) {
    return languageVoices[0];
  }

  // Final fallback
  return voices[0];
};