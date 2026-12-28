const mockPrisma = {
  calendarTask: {
    findMany: jest.fn(),
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  worker: {
    create: jest.fn(),
    findUnique: jest.fn(),
  },
  labourTask: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  shift: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  scheduleAlert: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  forumThread: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  forumMarketplace: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    PrismaClient: jest.fn(() => mockPrisma),
  };
});

import { CalendarTaskService } from '../src/services/calendarTaskService';
import labourSchedulingService from '../src/services/labourSchedulingService';
import forumService from '../src/services/forumService';

describe('Phase 10 critical service unit tests (mocked Prisma)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('CalendarTaskService', () => {
    const svc = new CalendarTaskService();

    it('rejects empty title, invalid startDate, and endDate earlier than startDate', async () => {
      await expect(svc.createTask('u1', { title: '   ', startDate: '2026-12-26T08:00:00Z' })).rejects.toThrow(/Title/i);
      await expect(svc.createTask('u1', { title: 'Task', startDate: 'not-a-date' })).rejects.toThrow(/valid ISO/i);
      await expect(
        svc.createTask('u1', {
          title: 'Task',
          startDate: '2026-12-27T08:00:00Z',
          endDate: '2026-12-26T08:00:00Z',
        })
      ).rejects.toThrow(/earlier/i);
    });

    it('normalizes HARVEST -> HARVESTING and scopes creates strictly to authenticated userId', async () => {
      mockPrisma.calendarTask.create.mockResolvedValueOnce({ id: 't1', userId: 'u1' });
      await svc.createTask('u1', {
        title: '  Harvest Paddy  ',
        taskType: 'HARVEST',
        priority: 'URGENT',
        startDate: '2026-12-28T06:00:00Z',
        userId: 'attacker-override', // mass assignment attempt must be ignored
      } as any);

      const data = mockPrisma.calendarTask.create.mock.calls[0][0].data;
      expect(data.userId).toBe('u1');
      expect(data.title).toBe('Harvest Paddy');
      expect(data.taskType).toBe('HARVESTING');
      expect(data.priority).toBe('URGENT');
    });

    it('returns not_found / forbidden / ok accurately on update & delete', async () => {
      mockPrisma.calendarTask.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 't1', userId: 'owner-a' })
        .mockResolvedValueOnce({ id: 't1', userId: 'owner-a' });
      mockPrisma.calendarTask.update.mockResolvedValueOnce({ id: 't1', completed: true });

      expect(await svc.updateTask('missing', 'u1', { completed: true })).toEqual({ status: 'not_found' });
      expect(await svc.updateTask('t1', 'attacker-b', { completed: true })).toEqual({ status: 'forbidden' });
      const ok = await svc.updateTask('t1', 'owner-a', { completed: true });
      expect(ok.status).toBe('ok');

      mockPrisma.calendarTask.findUnique.mockResolvedValueOnce({ id: 't1', userId: 'owner-a' });
      expect(await svc.deleteTask('t1', 'attacker-b')).toBe('forbidden');
    });

    it('filters listTasks by date range and completed flag', async () => {
      mockPrisma.calendarTask.findMany.mockResolvedValueOnce([]);
      await svc.listTasks('u1', {
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        completed: 'false',
      });
      const where = mockPrisma.calendarTask.findMany.mock.calls[0][0].where;
      expect(where.userId).toBe('u1');
      expect(where.completed).toBe(false);
      expect(where.startDate.gte).toBeInstanceOf(Date);
      expect(where.startDate.lte).toBeInstanceOf(Date);
    });
  });

  describe('LabourSchedulingService ownership & mass-assignment guards', () => {
    it('strips disallowed fields on createWorker', async () => {
      mockPrisma.worker.create.mockResolvedValueOnce({ id: 'w1' });
      await labourSchedulingService.createWorker('owner-a', {
        firstName: 'Ravi',
        lastName: 'K',
        phone: '9999999999',
        skills: ['harvesting'],
        hourlyRate: 120,
        availability: { mon: true },
        userId: 'evil-id',
        rating: 5,
        totalHours: 9999,
      });
      const data = mockPrisma.worker.create.mock.calls[0][0].data;
      expect(data.userId).toBe('owner-a');
      expect(data.rating).toBeUndefined();
      expect(data.totalHours).toBeUndefined();
    });

    it('rejects cross-user shift creation, shift status update, and alert read marking', async () => {
      mockPrisma.worker.findUnique.mockResolvedValueOnce({ id: 'w1', userId: 'owner-a' });
      mockPrisma.labourTask.findUnique.mockResolvedValueOnce({ id: 't1', userId: 'owner-a' });
      await expect(
        labourSchedulingService.createShift('attacker-b', {
          workerId: 'w1',
          taskId: 't1',
          date: '2026-12-26T08:00:00Z',
          startTime: '2026-12-26T08:00:00Z',
          endTime: '2026-12-26T12:00:00Z',
        })
      ).rejects.toMatchObject({ statusCode: 403 });

      mockPrisma.shift.findUnique.mockResolvedValueOnce({ id: 's1', task: { userId: 'owner-a' } });
      await expect(
        labourSchedulingService.updateShiftStatus('attacker-b', 's1', 'COMPLETED')
      ).rejects.toMatchObject({ statusCode: 403 });

      mockPrisma.scheduleAlert.findUnique.mockResolvedValueOnce({ id: 'a1', userId: 'owner-a' });
      await expect(labourSchedulingService.markAlertRead('attacker-b', 'a1')).rejects.toMatchObject({ statusCode: 403 });
    });

    it('calculates overtime accurately when owner completes a shift', async () => {
      mockPrisma.shift.findUnique.mockResolvedValueOnce({
        id: 's1',
        task: { userId: 'owner-a' },
        startTime: new Date('2026-12-26T08:00:00Z'),
        endTime: new Date('2026-12-26T12:00:00Z'), // 4h scheduled
        actualStart: new Date('2026-12-26T08:00:00Z'),
      });
      mockPrisma.shift.update.mockResolvedValueOnce({ id: 's1', overtimeHours: 2 });

      await labourSchedulingService.updateShiftStatus('owner-a', 's1', 'COMPLETED', {
        actualEnd: '2026-12-26T14:00:00Z', // 6h actual -> 2h overtime
      });

      const updateData = mockPrisma.shift.update.mock.calls[0][0].data;
      expect(updateData.overtimeHours).toBe(2);
    });
  });

  describe('ForumService mass-assignment allowlists', () => {
    it('strips authorId/isPinned/isLocked on updateThread', async () => {
      mockPrisma.forumThread.findUnique.mockResolvedValueOnce({ id: 'th1', authorId: 'owner-a' });
      mockPrisma.forumThread.update.mockResolvedValueOnce({ id: 'th1' });

      await forumService.updateThread('th1', 'owner-a', {
        title: 'Updated Title',
        authorId: 'evil-user',
        isPinned: true,
        isLocked: true,
        viewCount: 99999,
      });

      const data = mockPrisma.forumThread.update.mock.calls[0][0].data;
      expect(data.title).toBe('Updated Title');
      expect(data.authorId).toBeUndefined();
      expect(data.isPinned).toBeUndefined();
      expect(data.isLocked).toBeUndefined();
      expect(data.viewCount).toBeUndefined();
    });

    it('strips sellerId/viewCount on updateMarketplaceListing', async () => {
      mockPrisma.forumMarketplace.findUnique.mockResolvedValueOnce({ id: 'm1', sellerId: 'owner-a' });
      mockPrisma.forumMarketplace.update.mockResolvedValueOnce({ id: 'm1' });

      await forumService.updateMarketplaceListing('m1', 'owner-a', {
        price: 1500,
        sellerId: 'evil-user',
        viewCount: 50000,
      });

      const data = mockPrisma.forumMarketplace.update.mock.calls[0][0].data;
      expect(data.price).toBe(1500);
      expect(data.sellerId).toBeUndefined();
      expect(data.viewCount).toBeUndefined();
    });
  });
});
