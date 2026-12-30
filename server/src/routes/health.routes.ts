import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import { sendSuccess } from '../utils/response.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  sendSuccess(res, 200, {
    status: 'ok',
    service: 'mediorbit-server',
    database: getDatabaseStatus(),
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString(),
  });
});
