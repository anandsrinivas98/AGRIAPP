import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/index';
import { config } from '../src/config';
import { calendarTaskService, normalizeTaskType, normalizePriority } from '../src/services/calendarTaskService';
import labourSchedulingService from '../src/services/labourSchedulingService';
import forumService from '../src/services/forumService';
import { geminiService } from '../src/services/geminiService';
import { chatHistoryService } from '../src/services/chatHistoryService';
import { cacheService } from '../src/services/cacheService';
import { documentService } from '../src/services/documentService';

describe('Phase 9 OWASP API hardening & Cloud Calendar CRUD', () => {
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
  const refreshToken = jwt.sign(
    { userId: 'user-a', email: 'a@farm.test', role: 'FARMER', type: 'refresh' },
    config.jwt.secret,
    { expiresIn: '7d', algorithm: 'HS256' }
  );

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Cloud Calendar CRUD (/api/v1/planning/calendar/tasks & /api/calendar/tasks)', () => {
    it('normalizes task types and priorities safely', () => {
      expect(normalizeTaskType('HARVEST')).toBe('HARVESTING');
      expect(normalizeTaskType('irrigation')).toBe('IRRIGATION');
      expect(normalizeTaskType('unknown_type')).toBe('OTHER');
      expect(normalizePriority('urgent')).toBe('URGENT');
      expect(normalizePriority('bogus')).toBe('MEDIUM');
    });

    it('rejects unauthenticated requests with 401', async () => {
      expect((await request(app).get('/api/v1/planning/calendar/tasks')).status).toBe(401);
      expect((await request(app).post('/api/v1/planning/calendar/tasks').send({ title: 'X' })).status).toBe(401);
      expect((await request(app).get('/api/calendar/tasks')).status).toBe(401);
    });

    it('lists, creates, updates, and deletes owner calendar tasks via v1 API', async () => {
      const sampleTask = {
        id: 'task-1',
        userId: 'user-a',
        title: 'Drip Irrigation',
        crop: 'Tomato',
        taskType: 'IRRIGATION',
        startDate: new Date('2026-12-26T08:00:00.000Z'),
        priority: 'HIGH',
        completed: false,
      };
      jest.spyOn(calendarTaskService, 'listTasks').mockResolvedValueOnce([sampleTask as any]);
      jest.spyOn(calendarTaskService, 'createTask').mockResolvedValueOnce(sampleTask as any);
      jest.spyOn(calendarTaskService, 'updateTask').mockResolvedValueOnce({ status: 'ok', task: { ...sampleTask, completed: true } });
      jest.spyOn(calendarTaskService, 'deleteTask').mockResolvedValueOnce('ok');

      const listRes = await request(app)
        .get('/api/v1/planning/calendar/tasks')
        .set('Authorization', `Bearer ${tokenUserA}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);

      const createRes = await request(app)
        .post('/api/v1/planning/calendar/tasks')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ title: 'Drip Irrigation', crop: 'Tomato', taskType: 'IRRIGATION', startDate: '2026-12-26T08:00:00.000Z' });
      expect(createRes.status).toBe(201);
      expect(createRes.body.data.id).toBe('task-1');

      const updateRes = await request(app)
        .put('/api/v1/planning/calendar/tasks/task-1')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ completed: true });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.completed).toBe(true);

      const deleteRes = await request(app)
        .delete('/api/v1/planning/calendar/tasks/task-1')
        .set('Authorization', `Bearer ${tokenUserA}`);
      expect(deleteRes.status).toBe(200);
    });

    it('blocks cross-user calendar update/delete with 403 and returns 404 when missing', async () => {
      jest.spyOn(calendarTaskService, 'updateTask').mockResolvedValueOnce({ status: 'forbidden' });
      jest.spyOn(calendarTaskService, 'deleteTask').mockResolvedValueOnce('not_found');

      const putRes = await request(app)
        .put('/api/v1/planning/calendar/tasks/task-a')
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ completed: true });
      expect(putRes.status).toBe(403);

      const delRes = await request(app)
        .delete('/api/calendar/tasks/missing-id')
        .set('Authorization', `Bearer ${tokenUserA}`);
      expect(delRes.status).toBe(404);
    });

    it('returns 400 on invalid calendar task input', async () => {
      const res = await request(app)
        .post('/api/v1/planning/calendar/tasks')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ title: '', startDate: '2026-12-26T08:00:00.000Z' });
      expect(res.status).toBe(400);
    });
  });

  describe('Labour scheduling IDOR defenses', () => {
    it('blocks cross-user shift creation, shift status update, and alert read marking with 403', async () => {
      const forbiddenErr: any = new Error('Access denied');
      forbiddenErr.statusCode = 403;

      jest.spyOn(labourSchedulingService, 'createShift').mockRejectedValueOnce(forbiddenErr);
      jest.spyOn(labourSchedulingService, 'updateShiftStatus').mockRejectedValueOnce(forbiddenErr);
      jest.spyOn(labourSchedulingService, 'markAlertRead').mockRejectedValueOnce(forbiddenErr);

      const shiftCreate = await request(app)
        .post('/api/labour-scheduling/shifts')
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({
          workerId: 'worker-a',
          taskId: 'task-a',
          date: '2026-12-26T08:00:00.000Z',
          startTime: '2026-12-26T08:00:00.000Z',
          endTime: '2026-12-26T12:00:00.000Z',
        });
      expect(shiftCreate.status).toBe(403);

      const shiftPatch = await request(app)
        .patch('/api/labour-scheduling/shifts/shift-a/status')
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ status: 'COMPLETED' });
      expect(shiftPatch.status).toBe(403);

      const alertPatch = await request(app)
        .patch('/api/labour-scheduling/alerts/alert-a/read')
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(alertPatch.status).toBe(403);
    });
  });

  describe('Chatbot transparency, magic-byte validation & token safety', () => {
    it('rejects disguised executable uploaded as .jpg with 400', async () => {
      const fakeExeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
      const res = await request(app)
        .post('/api/chatbot')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .field('message', 'Check this leaf')
        .attach('image', fakeExeBuffer, { filename: 'leaf.jpg', contentType: 'image/jpeg' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid image file content/i);
    });

    it('reports source=fallback and isFallback=true when AI providers fail (never caches fallback)', async () => {
      jest.spyOn(documentService, 'hasDocuments').mockResolvedValueOnce(false);
      jest.spyOn(cacheService, 'get').mockResolvedValueOnce(null);
      const cacheSetSpy = jest.spyOn(cacheService, 'set').mockResolvedValueOnce(undefined as any);
      jest.spyOn(geminiService, 'generateResponseWithMeta').mockRejectedValueOnce(new Error('All providers down'));
      jest.spyOn(chatHistoryService, 'saveMessage').mockResolvedValue(undefined as any);

      const res = await request(app)
        .post('/api/chatbot')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ message: 'Best fertilizer schedule for rice farming?' });

      expect(res.status).toBe(200);
      expect(res.body.data.source).toBe('fallback');
      expect(res.body.data.isFallback).toBe(true);
      expect(res.body.data.fallbackReason).toBeTruthy();
      expect(cacheSetSpy).not.toHaveBeenCalled();
    });

    it('returns live Gemini source metadata and historyPersisted=false when DB save fails', async () => {
      jest.spyOn(documentService, 'hasDocuments').mockResolvedValueOnce(false);
      jest.spyOn(cacheService, 'get').mockResolvedValueOnce(null);
      jest.spyOn(cacheService, 'set').mockResolvedValueOnce(undefined as any);
      jest.spyOn(geminiService, 'generateResponseWithMeta').mockResolvedValueOnce({
        text: 'Use balanced NPK for rice.',
        source: 'gemini',
        model: 'gemini-2.5-flash',
        latencyMs: 850,
      });
      jest.spyOn(chatHistoryService, 'saveMessage').mockRejectedValue(new Error('Supabase pooler unreachable'));

      const res = await request(app)
        .post('/api/chatbot')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ message: 'Explain NPK ratio for paddy seedlings' });

      expect(res.status).toBe(200);
      expect(res.body.data.source).toBe('gemini');
      expect(res.body.data.model).toBe('gemini-2.5-flash');
      expect(res.body.data.isFallback).toBe(false);
      expect(res.body.data.historyPersisted).toBe(false);
    });

    it('does not accept refresh JWT as user identity in optionalAuth', async () => {
      jest.spyOn(documentService, 'hasDocuments').mockResolvedValueOnce(false);
      jest.spyOn(cacheService, 'get').mockResolvedValueOnce(null);
      jest.spyOn(cacheService, 'set').mockResolvedValueOnce(undefined as any);
      jest.spyOn(geminiService, 'generateResponseWithMeta').mockResolvedValueOnce({
        text: 'Hello farmer!',
        source: 'gemini',
        model: 'gemini-2.5-flash',
        latencyMs: 400,
      });
      const saveSpy = jest.spyOn(chatHistoryService, 'saveMessage').mockResolvedValue(undefined as any);

      const res = await request(app)
        .post('/api/chatbot')
        .set('Authorization', `Bearer ${refreshToken}`)
        .send({ message: 'Hello farming assistant' });

      expect(res.status).toBe(200);
      // Should be treated as 'guest', not 'user-a'
      expect(saveSpy.mock.calls[0][1]).toBe('guest');
    });
  });

  describe('Legacy yield & forum error-leakage guards', () => {
    it('flags /api/predict/yield legacy mock explicitly', async () => {
      const res = await request(app)
        .post('/api/predict/yield')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ crop: 'Rice', area: 2, avgRainfall: 200, pesticideUsage: 10, temperature: 25 });

      expect(res.status).toBe(200);
      expect(res.body.data.isMock).toBe(true);
      expect(res.body.data.source).toBe('mock-legacy');
    });

    it('does not leak stack traces on forum marketplace/knowledge 500 errors', async () => {
      jest.spyOn(forumService, 'getMarketplaceListings').mockRejectedValueOnce(new Error('DB secret detail'));
      jest.spyOn(forumService, 'getKnowledgeArticles').mockRejectedValueOnce(new Error('DB secret detail'));

      const mRes = await request(app).get('/api/forum/marketplace');
      expect(mRes.status).toBe(500);
      expect(mRes.body.details).toBeUndefined();
      expect(mRes.body.error).not.toMatch(/secret/i);

      const kRes = await request(app).get('/api/forum/knowledge');
      expect(kRes.status).toBe(500);
      expect(kRes.body.details).toBeUndefined();
      expect(kRes.body.error).not.toMatch(/secret/i);
    });
  });
});
