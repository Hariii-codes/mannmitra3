require('dotenv').config();
const { sequelize, User, Mood } = require('./models');

async function simpleTest() {
  try {
    console.log('🔍 Testing simple PostgreSQL connection...');

    // Test basic connection
    await sequelize.authenticate();
    console.log('✅ PostgreSQL connection successful');

    // Create tables without associations first
    await sequelize.sync({ force: true });
    console.log('✅ Database tables created successfully');

    // Test creating a user
    const testUser = await User.create({
      anonymousId: 'test-' + Date.now(),
      displayName: 'TestUser123',
      deviceId: 'test-device-' + Date.now(),
      encryptionKey: 'test-encryption-key-' + Date.now(),
      termsAccepted: new Date(),
      privacyAccepted: new Date(),
      consentGiven: true
    });
    console.log('✅ Test user created:', testUser.displayName);

    // Test creating a mood entry
    const testMood = await Mood.create({
      UserId: testUser.id,
      moodPrimary: 'happy',
      moodIntensity: 8
    });
    console.log('✅ Test mood entry created:', testMood.moodPrimary);

    // Test querying
    const foundUser = await User.findByPk(testUser.id);
    console.log('✅ User query successful:', foundUser.displayName);

    console.log('🎉 Simple test passed! PostgreSQL is working correctly!');

    // Clean up test data
    await testMood.destroy();
    await testUser.destroy();
    console.log('✅ Test data cleaned up');

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Simple test failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

simpleTest();