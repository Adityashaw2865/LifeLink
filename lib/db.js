// Cached MongoDB connection (safe for Next.js hot reload and serverless).
const mongoose = require('mongoose');
const cache = global._lifelinkMongoose || (global._lifelinkMongoose = { conn: null, promise: null });

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.');
  if (cache.conn) return cache.conn;
  if (!cache.promise) cache.promise = mongoose.connect(uri, { bufferCommands: false });
  cache.conn = await cache.promise;
  return cache.conn;
}
module.exports = connectDB;
