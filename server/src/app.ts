import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestTimer } from './middleware/requestTimer.js';
import { apiRouter } from './routes/index.js';

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // Allow same-origin / server-to-server / curl / Supertest requests with no Origin header
    if (!origin) {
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
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id', 'X-Response-Time-Ms'],
};

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsOptions));
app.use(requestTimer);
app.use(express.json({ limit: env.JSON_BODY_LIMIT }));

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);
