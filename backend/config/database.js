const { Sequelize } = require('sequelize');
const Redis = require('redis');

// PostgreSQL connection
const sequelize = new Sequelize(
  process.env.POSTGRES_DB || 'mannmitra',
  process.env.POSTGRES_USER || 'postgres',
  process.env.POSTGRES_PASSWORD || '1234',
  {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: process.env.POSTGRES_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 20,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// PostgreSQL connection function
const connectDB = async () => {
  try {
    // Authenticate the connection
    await sequelize.authenticate();
    console.log('✅ PostgreSQL connection established successfully');

    // Sync all models with database
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: true });
      console.log('✅ Database synchronized successfully');
    } else {
      await sequelize.sync();
      console.log('✅ Database synchronized successfully');
    }
  } catch (error) {
    console.error('❌ PostgreSQL connection error:', error.message);
    process.exit(1);
  }
};

// Redis connection
const connectRedis = async () => {
  if ((process.env.REDIS_ENABLED || 'true').toLowerCase() === 'false') {
    console.log('⚠️  Redis connection skipped (REDIS_ENABLED is false)');
    return null;
  }

  try {
    const redisClient = Redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    });

    redisClient.on('error', (err) => {
      console.error('❌ Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis Connected');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.warn('⚠️  Redis connection failed, continuing without Redis:', error.message);
    return null;
  }
};

module.exports = {
  sequelize,
  connectDB,
  connectRedis
};