import express from 'express';
import path from 'path';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

import { authRouter } from './server/routes/authRoutes.js';
import { memberRouter } from './server/routes/memberRoutes.js';
import { paymentRouter } from './server/routes/paymentRoutes.js';
import { adminRouter } from './server/routes/adminRoutes.js';
import { syncMonthlyDuesForActiveMembers } from './server/feeCalculator.js';
import { readDB } from './server/db.js';

async function startServer() {
  dotenv.config();

  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  // Global Middlewares
  const allowedOrigins = [
    'http://localhost:5173',
    'https://morepukur-byam-samiti-frontend-k27jdtp-zenos-droids-projects.vercel.app',
    process.env.CLIENT_URL,
  ].filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS blocked for origin: ${origin}`));
        }
      },
      credentials: true,
    })

  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Initialize DB and sync dues
  try {
    readDB();
    syncMonthlyDuesForActiveMembers();
  } catch (e) {
    console.error('Initial DB sync warning:', e);
  }

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      club: 'MOREPUKUR BYAM SAMITI',
      tagline: 'এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার',
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use('/api/auth', authRouter);
  app.use('/api/members', memberRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/admin', adminRouter);

  // Optional static frontend serve for production deployments.
  if (process.env.SERVE_FRONTEND === 'true') {
    const distPath = path.resolve(process.cwd(), '../frontend/dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(` MOREPUKUR BYAM SAMITI Server running on port ${PORT}`);
    console.log(` "এটা আমাদের সবার ক্লাব এবং আমরা সবাই এর পরিবার"`);
    console.log(`=======================================================`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
