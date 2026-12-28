import { Router, Response } from 'express';
import { body } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../../../middleware/auth';
import { validate } from '../../../middleware/validation';
import { AuthRequest } from '../../../shared/types/auth';
import { ApiResponse } from '../../../shared/utils/ApiResponse';

const prisma = new PrismaClient();
const router = Router();

router.use(authenticate);

/**
 * POST /api/v1/notifications/register
 * Registers an Expo / FCM / APNs push token for the authenticated user.
 */
router.post(
  '/register',
  [
    body('token').isString().trim().isLength({ min: 10, max: 512 }),
    body('platform').isIn(['android', 'ios']),
    body('appVersion').optional().isString().trim().isLength({ max: 32 }),
    body('locale').optional().isIn(['en', 'hi', 'ta', 'kn', 'te']),
    validate,
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { token, platform, appVersion, locale } = req.body;
      const record = await (prisma as any).deviceToken.upsert({
        where: { token },
        update: {
          userId: req.user!.userId,
          platform,
          appVersion: appVersion ?? null,
          locale: locale ?? 'en',
        },
        create: {
          userId: req.user!.userId,
          token,
          platform,
          appVersion: appVersion ?? null,
          locale: locale ?? 'en',
        },
      });
      ApiResponse.success(res, { id: record.id, platform: record.platform }, 'Device token registered');
    } catch (error: any) {
      ApiResponse.error(res, error.message || 'Failed to register device token', 500);
    }
  }
);

/**
 * DELETE /api/v1/notifications/unregister
 * Removes a device token on logout so notifications stop reaching signed-out devices.
 */
router.delete(
  '/unregister',
  [body('token').isString().trim().isLength({ min: 10, max: 512 }), validate],
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await (prisma as any).deviceToken.deleteMany({
        where: {
          userId: req.user!.userId,
          token: req.body.token,
        },
      });
      ApiResponse.success(res, null, 'Device token removed');
    } catch (error: any) {
      ApiResponse.error(res, error.message || 'Failed to remove device token', 500);
    }
  }
);

export default router;
