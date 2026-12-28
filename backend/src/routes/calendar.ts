import { Router, Response } from 'express';
import { auth } from '../middleware/auth';
import { AuthRequest } from '../shared/types/auth';
import { calendarTaskService } from '../services/calendarTaskService';

const router = Router();

/**
 * Legacy-compatible /api/calendar/tasks endpoints backed by real Prisma CalendarTask CRUD.
 */
router.get('/tasks', auth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const tasks = await calendarTaskService.listTasks(userId, {
      startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
      endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
      completed: typeof req.query.completed === 'string' ? req.query.completed : undefined,
    });

    res.json({ success: true, data: tasks });
  } catch (error: any) {
    console.error('Legacy GET /api/calendar/tasks error:', error?.message);
    res.status(500).json({ success: false, message: 'Failed to retrieve calendar tasks' });
  }
});

router.post('/tasks', auth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const task = await calendarTaskService.createTask(userId, req.body);
    res.status(201).json({ success: true, data: task });
  } catch (error: any) {
    const isValidation = /required|valid|characters|earlier/i.test(String(error?.message || ''));
    if (isValidation) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
    console.error('Legacy POST /api/calendar/tasks error:', error?.message);
    res.status(500).json({ success: false, message: 'Failed to create calendar task' });
  }
});

async function handleUpdate(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const outcome = await calendarTaskService.updateTask(req.params.id, userId, req.body);
    if (outcome.status === 'not_found') {
      res.status(404).json({ success: false, message: 'Calendar task not found' });
      return;
    }
    if (outcome.status === 'forbidden') {
      res.status(403).json({ success: false, message: 'Access denied to this calendar task' });
      return;
    }

    res.json({ success: true, data: outcome.task });
  } catch (error: any) {
    const isValidation = /required|valid|characters|earlier/i.test(String(error?.message || ''));
    if (isValidation) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
    console.error('Legacy UPDATE /api/calendar/tasks error:', error?.message);
    res.status(500).json({ success: false, message: 'Failed to update calendar task' });
  }
}

router.put('/tasks/:id', auth, handleUpdate);
router.patch('/tasks/:id', auth, handleUpdate);

router.delete('/tasks/:id', auth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const outcome = await calendarTaskService.deleteTask(req.params.id, userId);
    if (outcome === 'not_found') {
      res.status(404).json({ success: false, message: 'Calendar task not found' });
      return;
    }
    if (outcome === 'forbidden') {
      res.status(403).json({ success: false, message: 'Access denied to this calendar task' });
      return;
    }

    res.json({ success: true, message: 'Calendar task deleted' });
  } catch (error: any) {
    console.error('Legacy DELETE /api/calendar/tasks error:', error?.message);
    res.status(500).json({ success: false, message: 'Failed to delete calendar task' });
  }
});

export default router;
