require('dotenv').config();
const { Sequelize } = require('sequelize');

async function resetDatabase() {
  try {
    console.log('🔄 Resetting PostgreSQL database...');

    // Connect to default postgres database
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

    // Drop existing database
    try {
      await sequelize.query('DROP DATABASE IF EXISTS mannmitra');
      console.log('✅ Existing database dropped');
    } catch (error) {
      console.log('ℹ️  Database drop error (may not exist):', error.message);
    }

    // Create fresh database
    await sequelize.query('CREATE DATABASE mannmitra');
    console.log('✅ Fresh database "mannmitra" created');

    await sequelize.close();

    // Now initialize the models
    const { initModels } = require('./models');
    await initModels();
    console.log('✅ Models initialized successfully');

    // Test with sample data
    const { User, Mood } = require('./models');

    const testUser = await User.create({
      anonymousId: 'test-' + Date.now(),
      displayName: 'TestUser123',
      deviceId: 'test-device-' + Date.now(),
      termsAccepted: new Date(),
      privacyAccepted: new Date(),
      consentGiven: true
    });

    const testMood = await Mood.create({
      UserId: testUser.id,
      moodPrimary: 'happy',
      moodIntensity: 8
    });

    console.log('✅ Test data created successfully');
    console.log(`✅ User: ${testUser.displayName}, Mood: ${testMood.moodPrimary} (${testMood.moodIntensity}/10)`);

    // Clean up test data
    await testMood.destroy();
    await testUser.destroy();
    console.log('✅ Test data cleaned up');

    console.log('🎉 Database reset and setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database reset failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

resetDatabase();