import { app } from './app.js';

const PORT = Number(process.env.PORT ?? 5000);

const server = app.listen(PORT, () => {
  console.log(`[mediorbit-server] listening on http://localhost:${PORT}`);
});

const shutdown = (signal: string) => {
  console.log(`[mediorbit-server] received ${signal}, shutting down gracefully...`);
  server.close(() => process.exit(0));
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
