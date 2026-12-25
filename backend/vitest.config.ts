import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { NODE_ENV: 'test', MONGODB_URI: 'mongodb://unused', JWT_SECRET: 'test-only-secret-that-is-long-enough' },
    hookTimeout: 120_000,
  },
});
