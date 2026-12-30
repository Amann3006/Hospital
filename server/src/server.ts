import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { app } from './app.js';

async function bootstrap(): Promise<void> {
  const startHr = process.hrtime.bigint();

  try {
    await connectDatabase(env.MONGODB_URI);
    console.log('[mediorbit-db] connected to MongoDB');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[mediorbit-db] failed to connect: ${message}`);
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    const bootMs = Number(process.hrtime.bigint() - startHr) / 1_000_000;
    console.log(
      `[mediorbit-server] listening on http://localhost:${env.PORT} (${env.NODE_ENV}) — startup ${bootMs.toFixed(1)} ms`,
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[mediorbit-server] received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

void bootstrap();
