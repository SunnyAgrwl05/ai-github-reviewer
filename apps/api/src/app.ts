import express, { Application } from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from '@/config/env.js';
import { logger } from '@/utils/logger.js';
import { helmetMiddleware, corsMiddleware, apiRateLimiter } from '@/middleware/security.middleware.js';
import { notFoundHandler, globalErrorHandler } from '@/middleware/errorHandler.js';
import authRoutes from '@/routes/auth.routes.js';
import repoRoutes from '@/routes/repo.routes.js';
import aiRoutes from '@/routes/ai.routes.js';

export function createApp(): Application {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser(env.cookieSecret));
  app.use(apiRateLimiter);

  app.use(
    morgan('combined', {
      stream: { write: (message: string) => logger.info(message.trim()) },
    }),
  );

  app.get('/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/repos', repoRoutes);
  app.use('/api/ai', aiRoutes);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
