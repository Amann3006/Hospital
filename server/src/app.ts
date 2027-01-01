import cookieParser from 'cookie-parser';
import cors, { type CorsOptions } from 'cors';
import express, { type Request } from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { csrfProtect } from './middleware/csrfProtect.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestTimer } from './middleware/requestTimer.js';
import { apiRouter } from './routes/index.js';

function createCorsOptions(req: Request): CorsOptions {
  return {
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const requestOrigin = `${req.protocol}://${req.get('host')}`;
      if (origin === requestOrigin) {
        callback(null, true);
        return;
      }

      if (
        env.CORS_ORIGINS.includes(origin) ||
        (env.NODE_ENV !== 'production' && env.CORS_ORIGINS.includes('*'))
      ) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS policy: Origin ${origin} is not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-CSRF-Token'],
    exposedHeaders: ['X-Request-Id', 'X-Response-Time-Ms'],
  };
}

export const app = express();

app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'upgrade-insecure-requests': null,
      },
    },
  }),
);
app.use(requestTimer);
app.use(cookieParser());
app.use(express.json({ limit: env.JSON_BODY_LIMIT }));

// API routes: strict CORS allow-list + same-origin + CSRF double-submit protection
app.use(
  '/api',
  (req, res, next) => cors(createCorsOptions(req))(req, res, next),
  csrfProtect,
  apiRouter,
);
app.use('/api', notFound);

// Production single-server SPA serving when client/dist is built
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientDistPath = path.resolve(currentDir, '../../client/dist');
const hasClientBuild = fs.existsSync(path.join(clientDistPath, 'index.html'));

if (env.NODE_ENV === 'production' && hasClientBuild) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);
