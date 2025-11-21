
const pool = require('./config/database');

const createAiResponsesTable = async () => {
  const query = `
    CREATE TABLE IF NOT EXISTS ai_responses (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      sentiment_score NUMERIC NOT NULL,
      urgency VARCHAR(10) NOT NULL CHECK (urgency IN ('low', 'medium', 'high')),
      message_text TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  try {
    await pool.query(query);
    console.log('Table "ai_responses" created or already exists.');
  } catch (error) {
    console.error('Error creating "ai_responses" table:', error);
  } finally {
    pool.end();
  }
};

createAiResponsesTable();
