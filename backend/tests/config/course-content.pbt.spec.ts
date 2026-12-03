import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import fc from 'fast-check';
import { loadCourses } from '../../src/config/course-loader';
import { db } from '../../src/config/db';
import { progressService } from '../../src/services/progress.service';

const topicArb = fc.record({ topicTitle: fc.string({ minLength: 1, maxLength: 200 }), topicSummary: fc.string({ maxLength: 2000 }) });
const topicsArb = fc.array(topicArb, { minLength: 1, maxLength: 100 });

function writeTempCourse(topics: Array<{ topicTitle: string; topicSummary: string }>): { dir: string; cleanup: () => void } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-course-pbt-'));
  fs.writeFileSync(path.join(dir, 'pbt-course.json'), JSON.stringify({ courseTitle: 'PBT Course', gameFormat: 'antivirus-quest', topics }), 'utf-8');
  return { dir, cleanup: (): void => fs.rmSync(dir, { recursive: true, force: true }) };
}

describe('Property 4: Course Topic-to-Level Count and Content Preservation', () => {
  afterAll(() => { db.learnerProgress.clear(); });

  it('P4a — loadCourses: one course per file, correct topic count, all titles preserved', () => {
    fc.assert(fc.property(topicsArb, (topics) => {
      fc.pre(topics.every((t) => t.topicTitle.trim().length > 0));
      const { dir, cleanup } = writeTempCourse(topics);
      try {
        const courseMap = loadCourses(dir);
        if (courseMap.size !== 1) return false;
        const course = courseMap.get('pbt-course');
        if (!course) return false;
        if (course.topics.length !== topics.length) return false;
        for (let i = 0; i < topics.length; i++) {
          if (course.topics[i].topicTitle !== topics[i].topicTitle) return false;
        }
        return true;
      } finally { cleanup(); }
    }), { numRuns: 50 });
  });

  it('P4b — progressService.getOrCreate: levels.length === topics.length, level 0 available, rest locked', async () => {
    let counter = 0;
    await fc.assert(fc.asyncProperty(topicsArb, async (topics) => {
      fc.pre(topics.every((t) => t.topicTitle.trim().length > 0));
      const userId = `u-pbt4-${counter}`;
      const courseId = `c-pbt4-${counter}`;
      counter += 1;
      const progress = await progressService.getOrCreate(userId, courseId, topics.length);
      if (progress.levels.length !== topics.length) return false;
      if (progress.levels[0].status !== 'available') return false;
      for (let i = 1; i < progress.levels.length; i++) {
        if (progress.levels[i].status !== 'locked') return false;
      }
      return true;
    }), { numRuns: 50 });
  });
});
