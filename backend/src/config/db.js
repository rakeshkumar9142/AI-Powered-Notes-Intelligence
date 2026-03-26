const mongoose = require('mongoose');
const { env } = require('./env');

async function connectDB() {
  const uri = env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is required');

  // Mongoose connection options are intentionally minimal; defaults work for Atlas.
  await mongoose.connect(uri, {
    maxPoolSize: 10,
  });

  return mongoose.connection;
}

module.exports = { connectDB };

