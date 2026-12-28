import { PrismaClient, Priority, TaskType } from '@prisma/client';

const prisma = new PrismaClient();

const VALID_TASK_TYPES = new Set<string>(Object.values(TaskType));
const VALID_PRIORITIES = new Set<string>(Object.values(Priority));

export function normalizeTaskType(value?: string): TaskType {
  const upper = String(value || 'OTHER').trim().toUpperCase();
  if (upper === 'HARVEST') return TaskType.HARVESTING;
  if (VALID_TASK_TYPES.has(upper)) return upper as TaskType;
  return TaskType.OTHER;
}

export function normalizePriority(value?: string): Priority {
  const upper = String(value || 'MEDIUM').trim().toUpperCase();
  if (VALID_PRIORITIES.has(upper)) return upper as Priority;
  return Priority.MEDIUM;
}

function parseDateOrThrow(value: unknown, fieldName: string): Date {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${fieldName} is required and must be a valid date`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldName} must be a valid ISO date`);
  }
  return parsed;
}

export interface CalendarTaskPayload {
  title?: string;
  description?: string | null;
  taskType?: string;
  crop?: string | null;
  startDate?: string;
  endDate?: string | null;
  priority?: string;
  completed?: boolean;
}

export type OwnershipOutcome<T> =
  | { status: 'ok'; task: T }
  | { status: 'not_found' }
  | { status: 'forbidden' };

export class CalendarTaskService {
  async listTasks(userId: string, filters?: { startDate?: string; endDate?: string; completed?: string }) {
    const where: any = { userId };

    if (filters?.startDate) {
      const start = new Date(filters.startDate);
      if (!Number.isNaN(start.getTime())) {
        where.startDate = { ...where.startDate, gte: start };
      }
    }
    if (filters?.endDate) {
      const end = new Date(filters.endDate);
      if (!Number.isNaN(end.getTime())) {
        where.startDate = { ...where.startDate, lte: end };
      }
    }
    if (filters?.completed === 'true' || filters?.completed === 'false') {
      where.completed = filters.completed === 'true';
    }

    return prisma.calendarTask.findMany({
      where,
      orderBy: [{ completed: 'asc' }, { startDate: 'asc' }],
    });
  }

  async createTask(userId: string, payload: CalendarTaskPayload) {
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!title || title.length > 200) {
      throw new Error('Title is required and must be 200 characters or fewer');
    }

    const startDate = parseDateOrThrow(payload.startDate, 'startDate');
    const endDate = payload.endDate ? parseDateOrThrow(payload.endDate, 'endDate') : null;

    if (endDate && endDate.getTime() < startDate.getTime()) {
      throw new Error('endDate must not be earlier than startDate');
    }

    return prisma.calendarTask.create({
      data: {
        userId,
        title,
        description: typeof payload.description === 'string' ? payload.description.trim().slice(0, 1000) : null,
        taskType: normalizeTaskType(payload.taskType),
        crop: typeof payload.crop === 'string' ? payload.crop.trim().slice(0, 100) : null,
        startDate,
        endDate,
        priority: normalizePriority(payload.priority),
        completed: Boolean(payload.completed),
      },
    });
  }

  async updateTask(taskId: string, userId: string, payload: CalendarTaskPayload): Promise<OwnershipOutcome<any>> {
    const existing = await prisma.calendarTask.findUnique({ where: { id: taskId } });
    if (!existing) return { status: 'not_found' };
    if (existing.userId !== userId) return { status: 'forbidden' };

    const data: Record<string, unknown> = {};
    if (typeof payload.title === 'string') {
      const trimmed = payload.title.trim();
      if (!trimmed || trimmed.length > 200) {
        throw new Error('Title must be between 1 and 200 characters');
      }
      data.title = trimmed;
    }
    if (payload.description !== undefined) {
      data.description = typeof payload.description === 'string' ? payload.description.trim().slice(0, 1000) : null;
    }
    if (payload.taskType !== undefined) {
      data.taskType = normalizeTaskType(payload.taskType);
    }
    if (payload.crop !== undefined) {
      data.crop = typeof payload.crop === 'string' ? payload.crop.trim().slice(0, 100) : null;
    }
    if (payload.startDate !== undefined) {
      data.startDate = parseDateOrThrow(payload.startDate, 'startDate');
    }
    if (payload.endDate !== undefined) {
      data.endDate = payload.endDate ? parseDateOrThrow(payload.endDate, 'endDate') : null;
    }
    if (payload.priority !== undefined) {
      data.priority = normalizePriority(payload.priority);
    }
    if (typeof payload.completed === 'boolean') {
      data.completed = payload.completed;
    }

    const updated = await prisma.calendarTask.update({
      where: { id: taskId },
      data,
    });
    return { status: 'ok', task: updated };
  }

  async deleteTask(taskId: string, userId: string): Promise<'ok' | 'not_found' | 'forbidden'> {
    const existing = await prisma.calendarTask.findUnique({ where: { id: taskId } });
    if (!existing) return 'not_found';
    if (existing.userId !== userId) return 'forbidden';

    await prisma.calendarTask.delete({ where: { id: taskId } });
    return 'ok';
  }
}

export const calendarTaskService = new CalendarTaskService();
