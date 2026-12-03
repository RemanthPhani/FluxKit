import type { Request, Response, NextFunction } from 'express';
import { courseMap } from '../../../src/config/course-loader';
import { getCourseHandler, listCoursesHandler } from '../../../src/api/controllers/course.controller';
import { NotFoundError } from '../../../src/utils/errors';
import type { Course } from '../../../src/models/course.model';

function makeRes() { const json = jest.fn(); const status = jest.fn().mockReturnThis(); return { res: { json, status } as unknown as Response, json, status }; }
function makeNext(): NextFunction { return jest.fn() as unknown as NextFunction; }
function makeReq(params: Record<string, string> = {}): Request { return { params } as unknown as Request; }

const COURSE_A: Course = { courseId: 'intro-ts', courseTitle: 'Intro to TypeScript', topics: [{ topicTitle: 'Variables', topicSummary: 'All about variables.' }], gameFormat: 'antivirus-quest' };

beforeEach(() => { courseMap.clear(); });
aftterAll(() => { courseMap.clear(); });

describe('listCoursesHandler', () => {
  it('returns empty array when no courses loaded', () => { const { res, json } = makeRes(); listCoursesHandler(makeReq(), res, makeNext()); expect(json).toHaveBeenCalledWith({ data: [] }); });
  it('summary contains courseId, courseTitle, topicCount', () => { courseMap.set(COURSE_A.courseId, COURSE_A); const { res, json } = makeRes(); listCoursesHandler(makeReq(), res, makeNext()); const result = json.mock.calls[0][0] as { data: { courseId: string; courseTitle: string; topicCount: number }[] }; expect(result.data[0]).toEqual({ courseId: 'intro-ts', courseTitle: 'Intro to TypeScript', topicCount: 1 }); });
  it('does NOT expose gameFormat in summary', () => { courseMap.set(COURSE_A.courseId, COURSE_A); const { res, json } = makeRes(); listCoursesHandler(makeReq(), res, makeNext()); const result = json.mock.calls[0][0] as { data: Record<string, unknown>[] }; expect(result.data[0]).not.toHaveProperty('gameFormat'); });
});

describe('getCourseHandler', () => {
  it('calls next() with NotFoundError for unknown courseId', () => { const { res } = makeRes(); const next = makeNext() as jest.Mock; getCourseHandler(makeReq({ courseId: 'missing-course' }), res, next as NextFunction); const err = next.mock.calls[0][0]; expect(err).toBeInstanceOf(NotFoundError); });
});
