require('dotenv').config();
const { sequelize, User, Circle, Chat, Mood, initModels } = require('./models');

async function testDatabaseConnection() {
  try {
    console.log('🔍 Testing PostgreSQL connection...');

    // Test basic connection
    await sequelize.authenticate();
    console.log('✅ PostgreSQL connection successful');

    // Test model initialization
    await initModels();
    console.log('✅ Models initialized successfully');

    // Test creating a user
    const testUser = await User.create({
      anonymousId: 'test-' + Date.now(),
      displayName: 'TestUser123',
      deviceId: 'test-device-' + Date.now(),
      termsAccepted: new Date(),
      privacyAccepted: new Date(),
      consentGiven: true
    });
    console.log('✅ Test user created:', testUser.displayName);

    // Test creating a mood entry
    const testMood = await Mood.create({
      UserId: testUser.id,
      moodPrimary: 'happy',
      moodIntensity: 8,
      context: {
        triggers: ['good weather'],
        activities: ['walking']
      }
    });
    console.log('✅ Test mood entry created');

    // Test querying
    const foundUser = await User.findByPk(testUser.id);
    console.log('✅ User query successful:', foundUser.displayName);

    // Test associations
    const userWithMoods = await User.findByPk(testUser.id, {
      include: [{ model: Mood, as: 'moods' }]
    });
    console.log('✅ Association test successful, moods count:', userWithMoods.moods.length);

    // Clean up test data
    await testMood.destroy();
    await testUser.destroy();
    console.log('✅ Test data cleaned up');

    console.log('🎉 All database tests passed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testDatabaseConnection();