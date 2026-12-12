import express from 'express';
import cors from 'cors';
import { createApiRouter } from './routes/api.js';
import { AppError } from './services/errors.js';

export function createApp(options = {}) {
  const app = express();

  const allowedOrigins =
    typeof options.corsOrigin === 'string'
      ? options.corsOrigin
          .split(',')
          .map((o) => o.trim().replace(/\/+$/, ''))
          .filter(Boolean)
      : options.corsOrigin;

  app.use(
    cors({
      origin:
        Array.isArray(allowedOrigins) && allowedOrigins.length === 1
          ? allowedOrigins[0]
          : allowedOrigins || true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(options));

  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.status).json({
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }
    if (err?.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid identifier format.',
        code: 'INVALID_ID',
      });
    }
    console.error('[xypher-api] Unexpected error:', err);
    return res.status(500).json({
      error: 'Internal server error.',
      code: 'SERVER_ERROR',
    });
  });

  return app;
}
