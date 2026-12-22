// Serverless-safe MongoDB connection: reuses one connection across invocations.
import mongoose from 'mongoose';

let pending = null;

export async function connectDB(uri = process.env.MONGO_URI || process.env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!uri) throw new Error('MONGO_URI is not set');
  if (!pending) {
    pending = mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 }).catch((err) => {
      pending = null;
      throw err;
    });
  }
  await pending;
  return mongoose.connection;
}
