require('dotenv').config();
const { Sequelize } = require('sequelize');

async function setupDatabase() {
  try {
    console.log('🔧 Setting up PostgreSQL database...');

    // Connect to default postgres database to create our database
    const sequelize = new Sequelize(
      'postgres',
      process.env.POSTGRES_USER || 'postgres',
      process.env.POSTGRES_PASSWORD || '1234',
      {
        host: process.env.POSTGRES_HOST || 'localhost',
        port: process.env.POSTGRES_PORT || 5432,
        dialect: 'postgres',
        logging: false
      }
    );

    await sequelize.authenticate();
    console.log('✅ Connected to PostgreSQL default database');

    // Create the mannmitra database if it doesn't exist
    try {
      await sequelize.query('CREATE DATABASE mannmitra');
      console.log('✅ Database "mannmitra" created successfully');
    } catch (error) {
      if (error.parent?.code === '42P04') {
        console.log('✅ Database "mannmitra" already exists');
      } else {
        throw error;
      }
    }

    await sequelize.close();
    console.log('🎉 Database setup completed successfully!');

    // Now test the connection to our database
    const { initModels } = require('./models');
    await initModels();
    console.log('✅ Models initialized successfully');

    process.exit(0);
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  }
}

setupDatabase();