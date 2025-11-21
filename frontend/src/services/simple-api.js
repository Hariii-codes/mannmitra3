// Simple API service - debugging version
const API_BASE_URL = 'http://localhost:5003/api';

console.log('🔗 Simple API Base URL:', API_BASE_URL);

export const simpleRegister = async (userData) => {
  console.log('🌐 Starting registration request to:', `${API_BASE_URL}/auth/register`);
  console.log('📤 User data:', userData);

  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData)
    });

    console.log('📥 Response status:', response.status);
    console.log('📥 Response headers:', [...response.headers.entries()]);

    const data = await response.json();
    console.log('📥 Response data:', data);

    if (!response.ok) {
      throw new Error(data.message || 'Registration failed');
    }

    return data;
  } catch (error) {
    console.error('❌ Registration error:', error);
    throw error;
  }
};