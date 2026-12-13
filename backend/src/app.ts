import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler } from './middleware/errorHandler';
import { getCompanyDetails } from './utils/company';
import authRoutes from './routes/auth';
import dashboardRoutes from './routes/dashboard';
import departmentRoutes from './routes/departments';
import employeeRoutes from './routes/employees';
import idCardRoutes from './routes/idCards';
import verifyRoutes from './routes/verify';
import leaveRoutes from './routes/leaves';
import attendanceRoutes from './routes/attendance';
import auditRoutes from './routes/audit';

export function createApp() {
  const app = express();

  // Required on Google Cloud Run behind load balancer
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.FRONTEND_URL.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV === 'development') {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));

  const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: { error: 'Too many login attempts. Please wait and try again.', code: 'RATE_LIMITED' },
  });

  app.use('/api', generalLimiter);
  app.use('/api/auth/login', authLimiter);

  // Cloud Run liveness & readiness probes
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'nexus-ems-backend', timestamp: new Date().toISOString() });
  });

  app.get('/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ready', database: 'connected' });
    } catch (err) {
      res.status(503).json({ status: 'not_ready', database: 'disconnected', error: String(err) });
    }
  });

  app.use('/api/auth', authRoutes);
  app.get('/api/company', (_req, res) => {
    res.json({ company: getCompanyDetails() });
  });
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/employees', employeeRoutes);
  app.use('/api/id-cards', idCardRoutes);
  app.use('/api/verify', verifyRoutes);
  app.use('/api/leaves', leaveRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/audit-logs', auditRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);

  return app;
}
