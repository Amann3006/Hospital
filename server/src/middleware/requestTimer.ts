import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      startTimeHr?: bigint;
    }
  }
}

export function requestTimer(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  const requestId = req.header('x-request-id') || randomUUID();

  req.requestId = requestId;
  req.startTimeHr = start;
  res.setHeader('X-Request-Id', requestId);

  const originalWriteHead = res.writeHead.bind(res);
  res.writeHead = ((...args: Parameters<Response['writeHead']>) => {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
      res.setHeader('X-Response-Time-Ms', elapsedMs.toFixed(2));
    }
    return originalWriteHead(...args);
  }) as Response['writeHead'];

  next();
}
