import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { generateOTP } from '../../utils/otpGenerator';
import { emailService } from '../../utils/emailService';

const defaultPrisma = new PrismaClient();

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: 'FARMER' | 'AGRONOMIST' | 'ADMIN';
}

export interface SessionMeta {
  platform?: string;
  userAgent?: string;
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    avatar?: string | null;
    role: string;
    verified: boolean;
  };
  tokens: AuthTokenPair;
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateOpaqueRefreshToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export class AuthService {
  private prisma: any;

  constructor(prismaClient?: any) {
    this.prisma = prismaClient ?? defaultPrisma;
  }

  async register(data: RegisterData): Promise<{ message: string }> {
    const { email, password, firstName, lastName, phone, role = 'FARMER' } = data;

    const [existingUser, existingPending] = await Promise.all([
      this.prisma.user.findUnique({ where: { email } }),
      this.prisma.pendingUser.findUnique({ where: { email } }),
    ]);

    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    if (existingPending) {
      await this.prisma.pendingUser.delete({ where: { email } });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.pendingUser.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        phone,
        role,
        verificationOtp: otp,
        verificationOtpExpiry: otpExpiry,
      },
    });

    emailService.sendVerificationOTP(email, otp, firstName).catch((err) =>
      console.error('Failed to send verification email:', err)
    );

    return { message: 'Registration successful. Please check your email for verification code.' };
  }

  async verifyEmail(email: string, otp: string, meta?: SessionMeta): Promise<LoginResponse> {
    const pendingUser = await this.prisma.pendingUser.findUnique({ where: { email } });

    if (!pendingUser) {
      throw new Error('No pending registration found for this email');
    }

    if (pendingUser.verificationOtp !== otp) {
      throw new Error('Invalid verification code');
    }

    if (new Date() > pendingUser.verificationOtpExpiry) {
      throw new Error('Verification code has expired');
    }

    const user = await this.prisma.user.create({
      data: {
        email: pendingUser.email,
        password: pendingUser.password,
        firstName: pendingUser.firstName,
        lastName: pendingUser.lastName,
        phone: pendingUser.phone,
        role: pendingUser.role,
        verified: true,
      },
    });

    await this.prisma.pendingUser.delete({ where: { email } });

    const tokens = await this.issueTokenPair(user, meta);

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  /**
   * Issues a fresh 6-digit email verification OTP with a 60-second cooldown
   * derived from the current expiry window (non-enumerating for unknown emails).
   */
  async resendVerificationOtp(email: string): Promise<{ message: string; cooldownSeconds?: number }> {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const pendingUser = await this.prisma.pendingUser.findUnique({ where: { email: normalizedEmail } });

    if (!pendingUser) {
      return { message: 'If a pending registration exists for this email, a new verification code has been sent.' };
    }

    const nowMs = Date.now();
    const ttlMs = 10 * 60 * 1000;
    const cooldownMs = 60 * 1000;
    const expiryMs = new Date(pendingUser.verificationOtpExpiry).getTime();
    const issuedApproxMs = expiryMs - ttlMs;
    const elapsedMs = nowMs - issuedApproxMs;

    if (elapsedMs >= 0 && elapsedMs < cooldownMs) {
      const remainingSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
      return {
        message: `Please wait ${remainingSeconds}s before requesting another verification code.`,
        cooldownSeconds: remainingSeconds,
      };
    }

    const otp = generateOTP();
    const otpExpiry = new Date(nowMs + ttlMs);
    await this.prisma.pendingUser.update({
      where: { email: normalizedEmail },
      data: {
        verificationOtp: otp,
        verificationOtpExpiry: otpExpiry,
      },
    });

    emailService.sendVerificationOTP(normalizedEmail, otp, pendingUser.firstName).catch((err) =>
      console.error('Failed to resend verification email:', err)
    );

    return { message: 'A new verification code has been sent to your email.' };
  }

  async login(email: string, password: string, meta?: SessionMeta): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    if (!user.verified) {
      throw new Error('Please verify your email before logging in');
    }

    const tokens = await this.issueTokenPair(user, meta);

    return {
      user: this.sanitizeUser(user),
      tokens,
    };
  }

  async refreshToken(rawRefreshToken: string, meta?: SessionMeta): Promise<AuthTokenPair> {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      throw new Error('Refresh token is required');
    }

    // Explicitly reject JWT access tokens (format header.payload.signature) from being exchanged at /refresh
    if (rawRefreshToken.split('.').length === 3) {
      throw new Error('Access tokens cannot be used to refresh a session');
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!session) {
      throw new Error('Invalid refresh token');
    }

    // Reuse detection: presenting an already-rotated/revoked token revokes the entire session family
    if (session.revokedAt) {
      await this.prisma.refreshSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new Error('Refresh token reuse detected. Session family revoked.');
    }

    if (new Date() > new Date(session.expiresAt)) {
      await this.prisma.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      throw new Error('Refresh token expired');
    }

    const user = session.user ?? (await this.prisma.user.findUnique({ where: { id: session.userId } }));
    if (!user) {
      throw new Error('User not found');
    }

    // Atomic compare-and-swap prevents concurrent refresh TOCTOU race conditions
    const now = new Date();
    const revokeClaim = await this.prisma.refreshSession.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: now },
    });

    if (revokeClaim.count !== 1) {
      await this.prisma.refreshSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      throw new Error('Refresh token reuse detected. Session family revoked.');
    }

    const nextTokens = await this.issueTokenPair(user, {
      platform: meta?.platform ?? session.platform ?? undefined,
      userAgent: meta?.userAgent ?? session.userAgent ?? undefined,
    }, session.familyId);

    const nextSession = await this.prisma.refreshSession.findUnique({
      where: { tokenHash: hashRefreshToken(nextTokens.refreshToken) },
    });

    await this.prisma.refreshSession.update({
      where: { id: session.id },
      data: {
        replacedById: nextSession?.id ?? null,
      },
    });

    return nextTokens;
  }

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      return;
    }
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const session = await this.prisma.refreshSession.findUnique({ where: { tokenHash } });
    if (session && !session.revokedAt) {
      await this.prisma.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        role: true,
        verified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  async updateProfile(userId: string, data: { firstName?: string; lastName?: string; phone?: string }) {
    const updateData: Record<string, string | undefined> = {};
    if (data.firstName !== undefined) updateData.firstName = data.firstName.trim();
    if (data.lastName !== undefined) updateData.lastName = data.lastName.trim();
    if (data.phone !== undefined) updateData.phone = data.phone.trim();

    return this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        role: true,
        verified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async deleteAccount(userId: string, password: string, confirmation: string): Promise<void> {
    if (confirmation !== 'DELETE') {
      throw new Error('Confirmation must equal DELETE');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new Error('Invalid password');
    }

    await this.logoutAll(userId);
    if (this.prisma.deviceToken?.deleteMany) {
      await this.prisma.deviceToken.deleteMany({ where: { userId } });
    }
    await this.prisma.user.delete({ where: { id: userId } });
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      return;
    }

    const resetToken = jwt.sign(
      { userId: user.id, type: 'password-reset' },
      config.jwt.secret,
      { expiresIn: '1h', algorithm: 'HS256' }
    );

    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry,
      },
    });

    await emailService.sendPasswordResetEmail(email, resetToken, user.firstName);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      const decoded = jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] }) as any;
      if (decoded.type !== 'password-reset') {
        throw new Error('Invalid token type');
      }

      const user = await this.prisma.user.findUnique({ where: { id: decoded.userId } });
      if (!user || user.resetToken !== token || !user.resetTokenExpiry || new Date() > user.resetTokenExpiry) {
        throw new Error('Invalid or expired reset token');
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetToken: null,
          resetTokenExpiry: null,
        },
      });

      // Revoke all active mobile/v1 refresh sessions after password reset
      await this.logoutAll(user.id);
    } catch {
      throw new Error('Invalid or expired reset token');
    }
  }

  private sanitizeUser(user: any) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? null,
      avatar: user.avatar ?? null,
      role: user.role,
      verified: user.verified,
    };
  }

  private async issueTokenPair(
    user: { id: string; email: string; role: string },
    meta?: SessionMeta,
    existingFamilyId?: string
  ): Promise<AuthTokenPair> {
    if (!config.jwt.secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const accessExpiresInSeconds = config.jwt.accessExpiresInSeconds;
    const refreshExpiresInDays = config.jwt.refreshExpiresInDays;
    const refreshExpiresInSeconds = refreshExpiresInDays * 24 * 60 * 60;

    const accessToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
      },
      config.jwt.secret,
      { expiresIn: accessExpiresInSeconds, algorithm: 'HS256' }
    );

    const refreshToken = generateOpaqueRefreshToken();
    const tokenHash = hashRefreshToken(refreshToken);
    const familyId = existingFamilyId ?? crypto.randomUUID();
    const expiresAt = new Date(Date.now() + refreshExpiresInSeconds * 1000);

    await this.prisma.refreshSession.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash,
        platform: meta?.platform?.slice(0, 32) ?? null,
        userAgent: meta?.userAgent?.slice(0, 255) ?? null,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: accessExpiresInSeconds,
      refreshTokenExpiresIn: refreshExpiresInSeconds,
    };
  }
}
