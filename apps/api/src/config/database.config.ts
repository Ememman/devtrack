import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  uri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/devtrack',
  dbName: process.env.MONGODB_DB_NAME ?? 'devtrack',
}));
