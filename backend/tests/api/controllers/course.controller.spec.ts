import type { Request, Response, NextFunction } from 'express';
import { courseMap } from '../../../src/config/course-loader';
import { getCourseHandler, listCoursesHandler } from '../../../src/api/controllers/course.controller';
import { NotFoundError } from '../../../src/utils/errors';
import type { Course } from '../../../src/models/course.model';

function makeRes(): { res: Response; json: jest.Mock; status: jest.Mock } {
  const json = jest.fn();
  const status = jest.fn().mockReturnThis();
  const res = { json, status } as unknown as Response;
  return { res, json, status };
}
function makeNext(): NextFunction { return jest.fn() as unknown as NextFunction; }
function makeReq(params: Record<string, string> = {}): Request { return { params } as unknown as Request; }

const COURSE_A: Course = { courseId: 'intro-to-typescript', courseTitle: 'Intro to TypeScript', topics: [{ topicTitle: 'Variables', topicSummary: 'All about variables.' }, { topicTitle: 'Functions', topicSummary: 'How functions work.' }], gameFormat: 'antivirus-quest' };
const COURSE_B: Course = { courseId: 'advanced-angular', courseTitle: 'Advanced Angular', topics: [{ topicTitle: 'Change Detection', topicSummary: 'How Angular detects changes.' }], gameFormat: 'antivirus-quest' };

beforeEach(() => { courseMap.clear(); });
afterAll(() => { courseMap.clear(); });

describe('listCoursesHandler', () => {
  it('returns an empty array when no courses are loaded', () => {
    const { res, json } = makeRes();
    listCoursesHandler(makeReq(), res, makeNext());
    expect(json).toHaveBeenCalledWith({ data: [] });
  });
  it('returns a summary for every course in the map', () => {
    courseMap.set(COURSE_A.courseId, COURSE_A);
    courseMap.set(COURSE_B.courseId, COURSE_B);
    const { res, json } = makeRes();
    listCoursesHandler(makeReq(), res, makeNext());
    expect((json.mock.calls[0][0] as { data: unknown[] }).data).toHaveLength(2);
  });
  it('summary shape contains courseId, courseTitle, and topicCount', () => {
    courseMap.set(COURSE_A.courseId, COURSE_A);
    const { res, json } = makeRes();
    listCoursesHandler(makeReq(), res, makeNext());
    expect((json.mock.calls[0][0] as { data: unknown[] }).data[0]).toEqual({ courseId: 'intro-to-typescript', courseTitle: 'Intro to TypeScript', topicCount: 2 });
  });
  it('does NOT expose gameFormat in the summary', () => {
    courseMap.set(COURSE_A.courseId, COURSE_A);
    const { res, json } = makeRes();
    listCoursesHandler(makeReq(), res, makeNext());
    expect((json.mock.calls[0][0] as { data: Record<string, unknown>[] }).data[0]).not.toHaveProperty('gameFormat');
  });
});

describe('getCourseHandler', () => {
  it('returns the full course when courseId exists', () => {
    courseMap.set(COURSE_A.courseId, COURSE_A);
    const { res, json } = makeRes();
    const next = makeNext();
    getCourseHandler(makeReq({ courseId: 'intro-to-typescript' }), res, next);
    expect(next).not.toHaveBeenCalled();
    expect(json).toHaveBeenCalledWith({ data: { courseId: 'intro-to-typescript', courseTitle: 'Intro to TypeScript', topics: expect.any(Array) } });
  });
  it('calls next() with a NotFoundError when courseId is unknown', () => {
    const { res } = makeRes();
    const next = makeNext() as jest.Mock;
    getCourseHandler(makeReq({ courseId: 'does-not-exist' }), res, next as NextFunction);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(NotFoundError);
  });
});
