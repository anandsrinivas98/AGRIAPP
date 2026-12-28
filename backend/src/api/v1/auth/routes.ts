import { Router } from 'express';
import { body } from 'express-validator';
import { AuthController } from './controller';
import { validateRegistration, validateLogin, validatePasswordReset } from './validators';
import { authLimiter, otpLimiter } from '../../../middleware/rateLimiter';
import { authenticate } from '../../../middleware/auth';
import { validate } from '../../../middleware/validation';

const router = Router();
const authController = new AuthController();

router.post('/register', authLimiter, validateRegistration, authController.register);
router.post('/verify-email', otpLimiter, authController.verifyEmail);
router.post(
  '/resend-otp',
  otpLimiter,
  [body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address'), validate],
  authController.resendOtp
);
router.post('/login', authLimiter, validateLogin, authController.login);
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, validatePasswordReset, authController.resetPassword);
router.post('/refresh', authLimiter, authController.refreshToken);
router.post('/logout', authController.logout);

// Authenticated session & account management endpoints (store-compliant account deletion)
router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/me', authenticate, authController.getMe);
router.put(
  '/me',
  authenticate,
  [
    body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
    body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
    body('phone').optional().trim().isLength({ max: 20 }),
    validate,
  ],
  authController.updateMe
);
router.delete(
  '/me',
  authenticate,
  authLimiter,
  [
    body('password').notEmpty().withMessage('Password confirmation is required'),
    body('confirmation').equals('DELETE').withMessage('Confirmation must equal DELETE'),
    validate,
  ],
  authController.deleteMe
);

export default router;
