import type { Request, Response, NextFunction } from 'express';
import { courseMap } from '../../config/course-loader';
import { NotFoundError } from '../../utils/errors';
import { formatSuccess } from '../../utils/response';

interface CourseSummary {
  readonly courseId: string;
  readonly courseTitle: string;
  readonly topicCount: number;
}

export const listCoursesHandler = (_req: Request, res: Response, next: NextFunction): void => {
  try {
    const courses: CourseSummary[] = Array.from(courseMap.values()).map((course) => ({
      courseId: course.courseId,
      courseTitle: course.courseTitle,
      topicCount: course.topics.length,
    }));
    res.json(formatSuccess(courses));
  } catch (err) { next(err); }
};

export const getCourseHandler = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { courseId } = req.params as { courseId: string };
    const course = courseMap.get(courseId);
    if (course === undefined) throw new NotFoundError(`Course "${courseId}" not found.`);
    res.json(formatSuccess({ courseId: course.courseId, courseTitle: course.courseTitle, topics: course.topics.map((t) => ({ ...t, gameFormat: course.gameFormat })) }));
  } catch (err) { next(err); }
};
