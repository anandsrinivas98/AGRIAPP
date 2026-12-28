import { Request, Response } from 'express';
import { AuthService } from '../../../core/services/AuthService';
import { ApiResponse } from '../../../shared/utils/ApiResponse';
import { AuthRequest } from '../../../shared/types/auth';

export class AuthController {
  private authService: AuthService;

  constructor(authService?: AuthService) {
    this.authService = authService ?? new AuthService();
  }

  private extractMeta(req: Request) {
    const platformHeader = req.header('X-Client-Platform');
    return {
      platform: platformHeader || (typeof req.body?.platform === 'string' ? req.body.platform : undefined),
      userAgent: req.header('User-Agent'),
    };
  }

  register = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.authService.register(req.body);
      ApiResponse.success(res, result, 'Registration successful. Please check your email for verification.');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 400);
    }
  };

  verifyEmail = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, otp } = req.body;
      const result = await this.authService.verifyEmail(email, otp, this.extractMeta(req));
      ApiResponse.success(res, result, 'Email verified successfully');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 400);
    }
  };

  resendOtp = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email } = req.body ?? {};
      const result = await this.authService.resendVerificationOtp(email);
      if (result.cooldownSeconds) {
        res.status(429).json({ success: false, message: result.message, cooldownSeconds: result.cooldownSeconds });
        return;
      }
      ApiResponse.success(res, null, result.message);
    } catch (error: any) {
      ApiResponse.error(res, error.message, 400);
    }
  };

  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;
      const result = await this.authService.login(email, password, this.extractMeta(req));
      ApiResponse.success(res, result, 'Login successful');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 401);
    }
  };

  refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const refreshToken = req.body?.refreshToken;
      if (!refreshToken) {
        ApiResponse.error(res, 'Refresh token is required', 400);
        return;
      }
      const tokens = await this.authService.refreshToken(refreshToken, this.extractMeta(req));
      ApiResponse.success(res, { tokens }, 'Token refreshed successfully');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 401);
    }
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.authService.logout(req.body?.refreshToken);
      ApiResponse.success(res, null, 'Logged out successfully');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 500);
    }
  };

  logoutAll = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      await this.authService.logoutAll(req.user!.userId);
      ApiResponse.success(res, null, 'All sessions revoked');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 500);
    }
  };

  getMe = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = await this.authService.getProfile(req.user!.userId);
      ApiResponse.success(res, user);
    } catch (error: any) {
      ApiResponse.error(res, error.message, 404);
    }
  };

  updateMe = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = await this.authService.updateProfile(req.user!.userId, req.body);
      ApiResponse.success(res, user, 'Profile updated successfully');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 400);
    }
  };

  deleteMe = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { password, confirmation } = req.body ?? {};
      await this.authService.deleteAccount(req.user!.userId, password, confirmation);
      ApiResponse.success(res, null, 'Account permanently deleted');
    } catch (error: any) {
      const status = error.message === 'Invalid password' ? 401 : 400;
      ApiResponse.error(res, error.message, status);
    }
  };

  forgotPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email } = req.body;
      await this.authService.forgotPassword(email);
      ApiResponse.success(res, null, 'If an account exists with this email, a reset link has been sent');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 400);
    }
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    try {
      const { token, newPassword } = req.body;
      await this.authService.resetPassword(token, newPassword);
      ApiResponse.success(res, null, 'Password reset successful');
    } catch (error: any) {
      ApiResponse.error(res, error.message, 400);
    }
  };
}
