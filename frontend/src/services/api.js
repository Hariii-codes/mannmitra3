// API service for MannMitra backend
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5003/api';
console.log('🔗 API Base URL:', API_BASE_URL);

const api = {
  // Get auth headers
  getAuthHeaders: () => {
    const authData = localStorage.getItem('auth-storage');
    if (authData) {
      const { state } = JSON.parse(authData);
      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`
      };
    }
    return {
      'Content-Type': 'application/json'
    };
  },

  // Generic request wrapper
  request: async (endpoint, options = {}) => {
    const url = `${API_BASE_URL}${endpoint}`;
    console.log('🌐 API Request:', url, options);

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...api.getAuthHeaders(),
          ...options.headers
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('❌ API Error:', error);
      console.error('❌ URL was:', url);
      throw error;
    }
  },

  // Mood endpoints
  mood: {
    getHistory: async (days = 7) => {
      return api.request(`/mood?days=${days}`);
    },

    addEntry: async (moodData) => {
      return api.request('/mood', {
        method: 'POST',
        body: JSON.stringify(moodData)
      });
    }
  },

  // Chat endpoints
  chat: {
    getChats: async () => {
      return api.request('/chat');
    },

    createChat: async (chatData) => {
      return api.request('/chat', {
        method: 'POST',
        body: JSON.stringify(chatData)
      });
    },

    getMessages: async (chatId) => {
      return api.request(`/chat/${chatId}/messages`);
    },

    sendMessage: async (chatId, messageData) => {
      return api.request(`/chat/${chatId}/messages`, {
        method: 'POST',
        body: JSON.stringify(messageData)
      });
    }
  },

  // AI endpoints
  ai: {
    chat: async (message) => {
      return api.request('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message })
      });
    }
  },

  // Circles endpoints
  circles: {
    getAvailable: async (filters = {}) => {
      const params = new URLSearchParams(filters);
      return api.request(`/circles?${params}`);
    },

    join: async (circleId) => {
      return api.request(`/circles/${circleId}/join`, {
        method: 'POST'
      });
    },

    leave: async (circleId) => {
      return api.request(`/circles/${circleId}/leave`, {
        method: 'POST'
      });
    }
  }
};

export default api;