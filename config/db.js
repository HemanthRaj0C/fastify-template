const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/myapp';
const RETRY_MS = 5000;

// Fail fast (3s instead of the 30s default) when MongoDB is unreachable.
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 });
const db = client.db();

let warned = false;

// A failed connect() closes the client, so keep retrying until MongoDB is
// reachable: the app recovers on its own if it started before the database.
async function connectDB() {
  try {
    await client.connect();
    console.log('📦 Connected to MongoDB');
    return db;
  } catch (err) {
    if (!warned) {
      console.error(`MongoDB connection error: ${err.message} (retrying every ${RETRY_MS / 1000}s)`);
      warned = true;
    }
    setTimeout(() => connectDB().catch(() => {}), RETRY_MS).unref();
    throw err;
  }
}

function getDB() {
  return db;
}

module.exports = { connectDB, getDB, client };
