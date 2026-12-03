import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getCourseHandler, listCoursesHandler } from '../controllers/course.controller';

export const courseRoutes = Router();
courseRoutes.get('/', authMiddleware, listCoursesHandler);
courseRoutes.get('/:courseId', authMiddleware, getCourseHandler);
