const mongoose = require('mongoose');

mongoose.set('strictQuery', true);
mongoose.set('bufferCommands', false);

let connectionPromise = null;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectionPromise) {
    return connectionPromise;
  }
  if (mongoose.connection.readyState === 2) {
    return mongoose.connection.asPromise();
  }

  const mongoUri = process.env.MONGO_URL;
  if (!mongoUri) {
    throw new Error('MONGO_URL must be configured');
  }

  connectionPromise = mongoose.connect(mongoUri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    maxIdleTimeMS: 30_000,
    serverSelectionTimeoutMS: 15_000,
  }).catch((error) => {
    connectionPromise = null;
    throw error;
  });

  return connectionPromise;
}

module.exports = { connectToDatabase, mongoose };
