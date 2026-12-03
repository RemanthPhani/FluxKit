import type { Request, Response, NextFunction } from 'express';
import { courseMap } from '../../config/course-loader';
import { learnerProgressRepository } from '../../repositories/learner-progress.repository';
import { progressService, computeProgressAfterCompletion } from '../../services/progress.service';
import { AppError, NotFoundError, ValidationError } from '../../utils/errors';
import { formatSuccess } from '../../utils/response';

export const getProgressHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { courseId } = req.params as { courseId: string };
    const userId = req.userId as string;
    const course = courseMap.get(courseId);
    if (course === undefined) throw new NotFoundError(`Course "${courseId}" not found.`);
    const progress = await progressService.getOrCreate(userId, courseId, course.topics.length);
    res.json(formatSuccess(progress));
  } catch (err) { next(err); }
};

export const completeLevelHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { courseId } = req.params as { courseId: string };
    const userId = req.userId as string;
    const { levelIndex } = req.body as { levelIndex: unknown };
    if (typeof levelIndex !== 'number' || !Number.isInteger(levelIndex) || levelIndex < 0) {
      throw new ValidationError('levelIndex must be a non-negative integer.');
    }
    const course = courseMap.get(courseId);
    if (course === undefined) throw new NotFoundError(`Course "${courseId}" not found.`);
    const progress = await progressService.getOrCreate(userId, courseId, course.topics.length);
    if (levelIndex >= progress.levels.length) throw new ValidationError(`levelIndex ${levelIndex} is out of range for this course (max ${progress.levels.length - 1}).`);
    const updatedState = computeProgressAfterCompletion(progress, levelIndex);
    const saved = learnerProgressRepository.update(progress.id, { levels: updatedState.levels, courseCompleted: updatedState.courseCompleted, updatedAt: updatedState.updatedAt });
    if (saved === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to persist progress update.', 500);
    res.json(formatSuccess(saved));
  } catch (err) { next(err); }
};
