import express from 'express';
import cors from 'cors';
import { env, getActiveAIMode } from './config/env.js';
import { seedDatabaseIfEmpty } from './db/seed.js';
import { UPLOADS_DIR } from './db/sampleAssets.js';
import { apiLimiter } from './middleware/auth.js';

import authRoutes from './routes/auth.js';
import itemsRoutes from './routes/items.js';
import matchesRoutes from './routes/matches.js';
import claimsRoutes from './routes/claims.js';
import notificationsRoutes from './routes/notifications.js';
import assistantRoutes from './routes/assistant.js';
import locationsRoutes from './routes/locations.js';
import analyticsRoutes from './routes/analytics.js';
import adminRoutes from './routes/admin.js';
import demoRoutes from './routes/demo.js';

const app = express();
app.set('trust proxy', 1);

// Initialize DB schema & realistic campus demo dataset
seedDatabaseIfEmpty();

app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin, credentials: true }));
app.use(express.json({ limit: '4mb' }));
app.use('/api', apiLimiter);
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'The Lost & Found Detective API',
    health: '/api/health',
    aiMode: getActiveAIMode(),
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'The Lost & Found Detective API',
    aiMode: getActiveAIMode(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/claims', claimsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/locations', locationsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/demo', demoRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`[Detective API] Running on http://localhost:${env.port} (AI Mode: ${getActiveAIMode()})`);
  });
}

export default app;
