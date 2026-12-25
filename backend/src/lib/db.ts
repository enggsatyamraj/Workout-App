import mongoose from 'mongoose';
import { config } from '../config.js';

mongoose.set('strictQuery', 'throw');
// Query operators in a filter value are neutralised unless wrapped in mongoose.trusted().
mongoose.set('sanitizeFilter', true);

export async function connectDb(uri = config.MONGODB_URI) {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    autoIndex: false,
  });
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
}

export const disconnectDb = () => mongoose.disconnect();
