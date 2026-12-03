import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { loadCourses, validateCourseConfig } from '../../src/config/course-loader';

function writeJson(dir: string, filename: string, data: unknown): void { fs.writeFileSync(path.join(dir, filename), JSON.stringify(data), 'utf-8'); }
function writeRaw(dir: string, filename: string, content: string): void { fs.writeFileSync(path.join(dir, filename), content, 'utf-8'); }
function validPayload(): Record<string, unknown> {
  return { courseTitle: 'Introduction to TypeScript', gameFormat: 'quiz', topics: [{ topicTitle: 'Variables', topicSummary: 'Learn about variables' }] };
}

let tmpDir: string;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'course-loader-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

describe('loadCourses — valid input', () => {
  it('adds course with correct fields for a valid JSON file', () => {
    writeJson(tmpDir, 'intro-ts.json', validPayload());
    const result = loadCourses(tmpDir);
    expect(result.size).toBe(1);
    const course = result.get('intro-ts');
    expect(course!.courseId).toBe('intro-ts');
    expect(course!.courseTitle).toBe('Introduction to TypeScript');
    expect(course!.topics[0].topicTitle).toBe('Variables');
  });
});

describe('loadCourses — validation failures', () => {
  it('skips when courseTitle is missing', () => { const p = validPayload(); delete p['courseTitle']; writeJson(tmpDir, 'no-title.json', p); expect(loadCourses(tmpDir).size).toBe(0); });
  it('skips when topics is empty array', () => { writeJson(tmpDir, 'empty.json', { ...validPayload(), topics: [] }); expect(loadCourses(tmpDir).size).toBe(0); });
  it('skips invalid JSON', () => { writeRaw(tmpDir, 'bad.json', '{ not valid }'); expect(loadCourses(tmpDir).size).toBe(0); });
  it('defaults topicSummary to empty string when absent', () => {
    writeJson(tmpDir, 'no-summary.json', { ...validPayload(), topics: [{ topicTitle: 'Variables' }] });
    expect(loadCourses(tmpDir).get('no-summary')!.topics[0].topicSummary).toBe('');
  });
});

describe('validateCourseConfig', () => {
  it('returns Course for valid input', () => { expect(validateCourseConfig('id', validPayload())).not.toBeNull(); });
  it('returns null for null root', () => { expect(validateCourseConfig('id', null)).toBeNull(); });
  it('returns null when courseTitle exceeds 200 characters', () => { expect(validateCourseConfig('id', { ...validPayload(), courseTitle: 'A'.repeat(201) })).toBeNull(); });
  it('returns null when topics is empty', () => { expect(validateCourseConfig('id', { ...validPayload(), topics: [] })).toBeNull(); });
  it('returns null when topicTitle is missing', () => { expect(validateCourseConfig('id', { ...validPayload(), topics: [{}] })).toBeNull(); });
});
