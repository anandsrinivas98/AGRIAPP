import request from 'supertest';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { app } from '../src/index';
import { config } from '../src/config';
import { AuthService } from '../src/core/services/AuthService';
import { chatHistoryService } from '../src/services/chatHistoryService';
import { documentService } from '../src/services/documentService';

describe('Phase 7 backend security & contract regression tests', () => {
  const tokenUserA = jwt.sign(
    { userId: 'user-a', email: 'a@farm.test', role: 'FARMER', type: 'access' },
    config.jwt.secret,
    { expiresIn: '15m', algorithm: 'HS256' }
  );
  const tokenUserB = jwt.sign(
    { userId: 'user-b', email: 'b@farm.test', role: 'FARMER', type: 'access' },
    config.jwt.secret,
    { expiresIn: '15m', algorithm: 'HS256' }
  );

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects unauthenticated DELETE /api/chatbot/history/:sessionId with 401', async () => {
    const res = await request(app).delete('/api/chatbot/history/session_user-a_1');
    expect(res.status).toBe(401);
  });

  it('blocks User B from deleting User A chat session with 403', async () => {
    jest.spyOn(chatHistoryService, 'clearHistory').mockResolvedValueOnce({ status: 'forbidden' });
    const clearDocs = jest.spyOn(documentService, 'clearSessionDocs').mockResolvedValueOnce(undefined);

    const res = await request(app)
      .delete('/api/chatbot/history/session_user-a_1')
      .set('Authorization', `Bearer ${tokenUserB}`);

    expect(res.status).toBe(403);
    expect(clearDocs).not.toHaveBeenCalled();
  });

  it('allows User A to delete their own chat session', async () => {
    jest.spyOn(chatHistoryService, 'clearHistory').mockResolvedValueOnce({ status: 'deleted' });
    jest.spyOn(documentService, 'clearSessionDocs').mockResolvedValueOnce(undefined);

    const res = await request(app)
      .delete('/api/chatbot/history/session_user-a_1')
      .set('Authorization', `Bearer ${tokenUserA}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('blocks User B from reading User A chat history with 403', async () => {
    jest.spyOn(chatHistoryService, 'verifySessionOwnership').mockResolvedValueOnce('forbidden');

    const res = await request(app)
      .get('/api/chatbot/history/session_user-a_1')
      .set('Authorization', `Bearer ${tokenUserB}`);

    expect(res.status).toBe(403);
  });

  it('enforces 60-second cooldown and non-enumeration in AuthService.resendVerificationOtp', async () => {
    const updateMock = jest.fn().mockResolvedValue({});
    const mockPrisma = {
      pendingUser: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null) // unknown email -> generic response
          .mockResolvedValueOnce({
            email: 'new@farm.test',
            firstName: 'Ravi',
            verificationOtp: '123456',
            verificationOtpExpiry: new Date(Date.now() + 9 * 60 * 1000 + 45 * 1000), // issued ~15s ago
          })
          .mockResolvedValueOnce({
            email: 'old@farm.test',
            firstName: 'Asha',
            verificationOtp: '123456',
            verificationOtpExpiry: new Date(Date.now() + 5 * 60 * 1000), // issued ~5m ago
          }),
        update: updateMock,
      },
    };
    const svc = new AuthService(mockPrisma);

    const unknownRes = await svc.resendVerificationOtp('missing@farm.test');
    expect(unknownRes.cooldownSeconds).toBeUndefined();
    expect(unknownRes.message).toMatch(/if a pending registration exists/i);

    const cooledRes = await svc.resendVerificationOtp('new@farm.test');
    expect(cooledRes.cooldownSeconds).toBeGreaterThan(0);
    expect(updateMock).not.toHaveBeenCalled();

    const freshRes = await svc.resendVerificationOtp('old@farm.test');
    expect(freshRes.cooldownSeconds).toBeUndefined();
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock.mock.calls[0][0].data.verificationOtp).toMatch(/^\d{6}$/);
  });

  it('marks /api/recommend fallback explicitly with available=false and source=fallback', async () => {
    jest.spyOn(axios, 'post').mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const res = await request(app)
      .post('/api/recommend')
      .send({ N: 90, P: 42, K: 43, pH: 6.5, temperature: 24, humidity: 80, rainfall: 200, location: 'Bengaluru' });

    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
    expect(res.body.source).toBe('fallback');
  });
});
