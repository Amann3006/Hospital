import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import '../src/models/appointment.model.js';
import '../src/models/doctor.model.js';
import '../src/models/patient.model.js';
import '../src/models/user.model.js';

// Set deterministic test environment variables BEFORE importing app/env
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/mediorbit-test-placeholder';
process.env.JWT_SECRET = 'test-only-secret-key-with-more-than-32-characters-12345';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.JSON_BODY_LIMIT = '100kb';

let mongoServer: MongoMemoryServer | undefined;

beforeAll(async () => {
  const externalUri = process.env.TEST_MONGODB_URI;
  if (externalUri) {
    await mongoose.connect(externalUri);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }
  // Ensure partial unique indexes are built before tests exercise conflict handling
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});
