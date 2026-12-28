import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/index';
import { config } from '../src/config';
import { AuthService, hashRefreshToken } from '../src/core/services/AuthService';

/**
 * In-memory fake Prisma client strictly for deterministic regression testing
 * of mobile session rotation, reuse detection, logout revocation, and account deletion
 * without modifying the live database.
 */
function createInMemoryPrisma() {
  const users = new Map<string, any>();
  const sessions = new Map<string, any>();
  let seq = 1;

  return {
    users,
    sessions,
    user: {
      findUnique: async ({ where }: any) => {
        if (where.id) return users.get(where.id) ?? null;
        if (where.email) {
          return Array.from(users.values()).find((u) => u.email === where.email) ?? null;
        }
        return null;
      },
      update: async ({ where, data }: any) => {
        const current = users.get(where.id);
        if (!current) throw new Error('User not found');
        const updated = { ...current, ...data, updatedAt: new Date() };
        users.set(where.id, updated);
        return updated;
      },
      delete: async ({ where }: any) => {
        const current = users.get(where.id);
        users.delete(where.id);
        for (const [id, s] of sessions.entries()) {
          if (s.userId === where.id) sessions.delete(id);
        }
        return current;
      },
    },
    refreshSession: {
      create: async ({ data }: any) => {
        const id = `sess_${seq++}`;
        const record = { id, revokedAt: null, replacedById: null, createdAt: new Date(), updatedAt: new Date(), ...data };
        sessions.set(id, record);
        return record;
      },
      findUnique: async ({ where, include }: any) => {
        const record = Array.from(sessions.values()).find((s) => s.tokenHash === where.tokenHash) ?? null;
        if (!record) return null;
        if (include?.user) {
          return { ...record, user: users.get(record.userId) ?? null };
        }
        return record;
      },
      update: async ({ where, data }: any) => {
        const current = sessions.get(where.id);
        if (!current) throw new Error('Session not found');
        const updated = { ...current, ...data, updatedAt: new Date() };
        sessions.set(where.id, updated);
        return updated;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const [id, s] of sessions.entries()) {
          const matchesFamily = where.familyId ? s.familyId === where.familyId : true;
          const matchesUser = where.userId ? s.userId === where.userId : true;
          const matchesRevoked = where.revokedAt === null ? s.revokedAt === null : true;
          if (matchesFamily && matchesUser && matchesRevoked) {
            sessions.set(id, { ...s, ...data, updatedAt: new Date() });
            count++;
          }
        }
        return { count };
      },
    },
  };
}

describe('Phase 3 Mobile Readiness & Security Regression Tests', () => {
  describe('1. Short-lived access tokens + opaque refresh rotation & revocation', () => {
    let fakePrisma: ReturnType<typeof createInMemoryPrisma>;
    let authService: AuthService;
    let userId: string;

    beforeEach(async () => {
      fakePrisma = createInMemoryPrisma();
      authService = new AuthService(fakePrisma);
      userId = 'usr_farmer_1';
      fakePrisma.users.set(userId, {
        id: userId,
        email: 'farmer@agrisense.test',
        password: await bcrypt.hash('StrongPass1', 4),
        firstName: 'Ravi',
        lastName: 'Kumar',
        phone: '+919999999999',
        avatar: null,
        role: 'FARMER',
        verified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    it('issues a 15m JWT access token with role/type claims and stores only hashed opaque refresh token', async () => {
      const result = await authService.login('farmer@agrisense.test', 'StrongPass1', { platform: 'android' });

      expect(result.tokens.accessTokenExpiresIn).toBe(900);
      expect(result.tokens.refreshToken.split('.').length).not.toBe(3); // opaque, not JWT

      const decoded = jwt.verify(result.tokens.accessToken, config.jwt.secret, { algorithms: ['HS256'] }) as any;
      expect(decoded.userId).toBe(userId);
      expect(decoded.role).toBe('FARMER');
      expect(decoded.type).toBe('access');
      expect(decoded.exp - decoded.iat).toBe(900);

      // Raw refresh token must NEVER exist in DB
      const storedSessions = Array.from(fakePrisma.sessions.values());
      expect(storedSessions).toHaveLength(1);
      expect(storedSessions[0].tokenHash).toBe(hashRefreshToken(result.tokens.refreshToken));
      expect(storedSessions[0].tokenHash).not.toBe(result.tokens.refreshToken);
    });

    it('rotates refresh tokens atomically and detects replay attacks by revoking the whole family', async () => {
      const login = await authService.login('farmer@agrisense.test', 'StrongPass1', { platform: 'android' });
      const firstRefresh = login.tokens.refreshToken;

      const rotated = await authService.refreshToken(firstRefresh);
      expect(rotated.refreshToken).not.toBe(firstRefresh);

      const allSessionsBeforeReplay = Array.from(fakePrisma.sessions.values());
      expect(allSessionsBeforeReplay).toHaveLength(2);
      const firstRecord = allSessionsBeforeReplay.find((s) => s.tokenHash === hashRefreshToken(firstRefresh));
      const secondRecord = allSessionsBeforeReplay.find((s) => s.tokenHash === hashRefreshToken(rotated.refreshToken));
      expect(firstRecord.revokedAt).not.toBeNull();
      expect(firstRecord.familyId).toBe(secondRecord.familyId);
      expect(secondRecord.revokedAt).toBeNull();

      // Replay the old rotated refresh token -> must revoke entire family!
      await expect(authService.refreshToken(firstRefresh)).rejects.toThrow(/reuse detected/i);
      const secondAfterReplay = fakePrisma.sessions.get(secondRecord.id);
      expect(secondAfterReplay.revokedAt).not.toBeNull();
    });

    it('rejects ordinary JWT access tokens passed to refreshToken()', async () => {
      const login = await authService.login('farmer@agrisense.test', 'StrongPass1');
      await expect(authService.refreshToken(login.tokens.accessToken)).rejects.toThrow(/access tokens cannot be used/i);
    });

    it('revokes session on logout and revokes all sessions on logoutAll', async () => {
      const s1 = await authService.login('farmer@agrisense.test', 'StrongPass1', { platform: 'android' });
      const s2 = await authService.login('farmer@agrisense.test', 'StrongPass1', { platform: 'ios' });

      await authService.logout(s1.tokens.refreshToken);
      await expect(authService.refreshToken(s1.tokens.refreshToken)).rejects.toThrow(/reuse detected/i);

      await authService.logoutAll(userId);
      for (const sess of fakePrisma.sessions.values()) {
        expect(sess.revokedAt).not.toBeNull();
      }
      await expect(authService.refreshToken(s2.tokens.refreshToken)).rejects.toThrow();
    });

    it('requires password and literal DELETE confirmation for account deletion', async () => {
      await expect(authService.deleteAccount(userId, 'StrongPass1', 'NO')).rejects.toThrow(/DELETE/i);
      await expect(authService.deleteAccount(userId, 'WrongPass', 'DELETE')).rejects.toThrow(/invalid password/i);
      expect(fakePrisma.users.has(userId)).toBe(true);

      await authService.deleteAccount(userId, 'StrongPass1', 'DELETE');
      expect(fakePrisma.users.has(userId)).toBe(false);
      expect(fakePrisma.sessions.size).toBe(0);
    });

    it('permits exactly one winner on concurrent refresh token rotation (TOCTOU defense)', async () => {
      const login = await authService.login('farmer@agrisense.test', 'StrongPass1', { platform: 'android' });
      const raw = login.tokens.refreshToken;

      const results = await Promise.allSettled([
        authService.refreshToken(raw),
        authService.refreshToken(raw),
      ]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
    });
  });

  describe('2. Express middleware & endpoint regressions', () => {
    it('rejects tokens with type=refresh on protected endpoints', async () => {
      const refreshLikeJwt = jwt.sign({ userId: 'u1', type: 'refresh' }, config.jwt.secret, {
        algorithm: 'HS256',
        expiresIn: '1h',
      });
      const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${refreshLikeJwt}`);
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid token type/i);
    });

    it('requires authentication for DELETE /api/v1/auth/me and POST /api/v1/notifications/register', async () => {
      const delRes = await request(app).delete('/api/v1/auth/me').send({ password: 'x', confirmation: 'DELETE' });
      expect(delRes.status).toBe(401);

      const notifRes = await request(app)
        .post('/api/v1/notifications/register')
        .send({ token: 'ExponentPushToken[abc123456]', platform: 'android' });
      expect(notifRes.status).toBe(401);
    });

    it('keeps legacy web JWT (no type claim) accepted for backwards compatibility', async () => {
      const legacyWebToken = jwt.sign({ userId: 'u1', email: 'web@test.com' }, config.jwt.secret, {
        algorithm: 'HS256',
        expiresIn: '1h',
      });
      // Passes auth middleware; route responds with 404/500 instead of 401 token error
      const res = await request(app).get('/api/v1/notifications/nonexistent').set('Authorization', `Bearer ${legacyWebToken}`);
      expect(res.status).not.toBe(401);
    });

    it('returns honest unavailable state (no fabricated mock prices) from GET /api/v1/market/live-prices when API key is missing', async () => {
      const originalKey = config.market.agmarknetApiKey;
      const originalOgd = config.market.ogdApiKey;
      config.market.agmarknetApiKey = '';
      config.market.ogdApiKey = '';

      try {
        const res = await request(app).get('/api/v1/market/live-prices');
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.available).toBe(false);
        expect(res.body.data.source).toBe('unavailable');
        expect(res.body.data.records).toEqual([]);
      } finally {
        config.market.agmarknetApiKey = originalKey;
        config.market.ogdApiKey = originalOgd;
      }
    });

    it('rejects empty refresh request body at POST /api/v1/auth/refresh', async () => {
      const res = await request(app).post('/api/v1/auth/refresh').send({});
      expect(res.status).toBe(400);
    });

    it('validates platform field on notification registration when authenticated', async () => {
      const token = jwt.sign({ userId: 'u1', email: 'a@b.com', role: 'FARMER', type: 'access' }, config.jwt.secret, {
        algorithm: 'HS256',
        expiresIn: '15m',
      });
      const res = await request(app)
        .post('/api/v1/notifications/register')
        .set('Authorization', `Bearer ${token}`)
        .send({ token: 'ExponentPushToken[abc123456]', platform: 'windows_phone' });
      expect(res.status).toBe(400);
    });
  });
});
