import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb, disconnectDb } from './lib/db.js';
import { logger } from './lib/logger.js';

await connectDb();
const server = createApp().listen(config.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, 'Could not start');
    process.exit(1);
  }
  logger.info(`API listening on port ${config.PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    logger.info('Shutting down');
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
