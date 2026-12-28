import { Router } from 'express';
import { authenticate } from '../../middleware/auth';

// Import route modules
import authRoutes from './auth/routes';
import farmRoutes from './farm/routes';
import aiRoutes from './ai/routes';
import communityRoutes from './community/routes';
import marketRoutes from './market/routes';
import planningRoutes from './planning/routes';
import notificationRoutes from './notifications/routes';

const router = Router();

/**
 * @swagger
 * /api/v1:
 *   get:
 *     summary: API Status
 *     description: Returns the status of the API v1
 *     responses:
 *       200:
 *         description: API is running
 */
router.get('/', (_req, res) => {
  res.json({
    message: 'AgriSense API v1 is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      auth: '/api/v1/auth',
      farm: '/api/v1/farm',
      ai: '/api/v1/ai',
      community: '/api/v1/community',
      market: '/api/v1/market',
      planning: '/api/v1/planning',
      notifications: '/api/v1/notifications',
    },
  });
});

// Public authentication routes (authenticated sub-routes enforced internally)
router.use('/auth', authRoutes);

// Market routes enforce auth internally only on protected endpoints (live-prices is public proxy)
router.use('/market', marketRoutes);

// Protected domain routes
router.use('/farm', authenticate, farmRoutes);
router.use('/ai', authenticate, aiRoutes);
router.use('/community', authenticate, communityRoutes);
router.use('/planning', authenticate, planningRoutes);
router.use('/notifications', authenticate, notificationRoutes);

export default router;
