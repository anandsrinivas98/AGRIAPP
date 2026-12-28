import { Response } from 'express';
import { AuthRequest } from '../../../shared/types/auth';
import { ApiResponse } from '../../../shared/utils/ApiResponse';
import { calendarTaskService } from '../../../services/calendarTaskService';
import labourSchedulingService from '../../../services/labourSchedulingService';

export class PlanningController {
  getCalendarTasks = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ApiResponse.error(res, 'Authentication required', 401);
        return;
      }

      const tasks = await calendarTaskService.listTasks(userId, {
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
        completed: typeof req.query.completed === 'string' ? req.query.completed : undefined,
      });

      ApiResponse.success(res, tasks, 'Calendar tasks retrieved');
    } catch (error: any) {
      console.error('Get calendar tasks error:', error?.message);
      ApiResponse.error(res, 'Failed to retrieve calendar tasks', 500);
    }
  };

  createCalendarTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ApiResponse.error(res, 'Authentication required', 401);
        return;
      }

      const task = await calendarTaskService.createTask(userId, req.body);
      ApiResponse.created(res, task, 'Calendar task created');
    } catch (error: any) {
      const isValidation = /required|valid|characters|earlier/i.test(String(error?.message || ''));
      if (isValidation) {
        ApiResponse.error(res, error.message, 400);
        return;
      }
      console.error('Create calendar task error:', error?.message);
      ApiResponse.error(res, 'Failed to create calendar task', 500);
    }
  };

  updateCalendarTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ApiResponse.error(res, 'Authentication required', 401);
        return;
      }

      const outcome = await calendarTaskService.updateTask(req.params.id, userId, req.body);
      if (outcome.status === 'not_found') {
        ApiResponse.error(res, 'Calendar task not found', 404);
        return;
      }
      if (outcome.status === 'forbidden') {
        ApiResponse.error(res, 'Access denied to this calendar task', 403);
        return;
      }

      ApiResponse.success(res, outcome.task, 'Calendar task updated');
    } catch (error: any) {
      const isValidation = /required|valid|characters|earlier/i.test(String(error?.message || ''));
      if (isValidation) {
        ApiResponse.error(res, error.message, 400);
        return;
      }
      console.error('Update calendar task error:', error?.message);
      ApiResponse.error(res, 'Failed to update calendar task', 500);
    }
  };

  deleteCalendarTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ApiResponse.error(res, 'Authentication required', 401);
        return;
      }

      const outcome = await calendarTaskService.deleteTask(req.params.id, userId);
      if (outcome === 'not_found') {
        ApiResponse.error(res, 'Calendar task not found', 404);
        return;
      }
      if (outcome === 'forbidden') {
        ApiResponse.error(res, 'Access denied to this calendar task', 403);
        return;
      }

      ApiResponse.success(res, null, 'Calendar task deleted');
    } catch (error: any) {
      console.error('Delete calendar task error:', error?.message);
      ApiResponse.error(res, 'Failed to delete calendar task', 500);
    }
  };

  getLabourScheduling = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ApiResponse.error(res, 'Authentication required', 401);
        return;
      }

      const analytics = await labourSchedulingService.getDashboardAnalytics(userId);
      ApiResponse.success(res, analytics, 'Labour scheduling summary retrieved');
    } catch (error: any) {
      console.error('Labour scheduling summary error:', error?.message);
      ApiResponse.error(res, 'Failed to retrieve labour scheduling summary', 500);
    }
  };
}
