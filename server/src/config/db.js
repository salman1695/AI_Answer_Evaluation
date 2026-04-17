const mongoose = require('mongoose');
let mongoServer;

const connectDB = async () => {
  console.log('🔄 Initializing database connection...');
  console.log('Environment: USE_IN_MEMORY_DB =', process.env.USE_IN_MEMORY_DB);
  
  // If USE_IN_MEMORY_DB is set, use in-memory MongoDB
  if (process.env.USE_IN_MEMORY_DB === 'true') {
    try {
      console.log('🚀 Starting in-memory MongoDB...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      
      mongoServer = await MongoMemoryServer.create({
        binary: {
          version: '6.0.7',
          downloadDir: './.mongodb-binaries',
          skipMD5: true,
        },
        instance: {
          port: 0,
          dbName: 'ai-answer-test',
        },
      });
      
      const uri = mongoServer.getUri();
      console.log('📦 MongoDB Memory Server created:', uri);
      
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 10000,
      });
      
      console.log('✅ Successfully connected to in-memory MongoDB');
      return;
    } catch (err) {
      console.error('❌ In-memory MongoDB failed:', err.message);
      throw err;
    }
  }

  // Otherwise try to connect to regular MongoDB
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ai-answer-eval';
  try {
    console.log('🔗 Connecting to MongoDB at:', uri);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('⚠️  Continuing without database...');
    // Don't throw - allow server to run without DB
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
      mongoServer = null;
    }
  } catch (err) {
    console.error('Error disconnecting DB:', err.message);
  }
};

module.exports = { connectDB, disconnectDB };
