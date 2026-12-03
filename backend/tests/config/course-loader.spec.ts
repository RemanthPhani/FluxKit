import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { loadCourses, validateCourseConfig } from '../../src/config/course-loader';

function writeJson(dir: string, filename: string, data: unknown): void { fs.writeFileSync(path.join(dir, filename), JSON.stringify(data), 'utf-8'); }
function writeRaw(dir: string, filename: string, content: string): void { fs.writeFileSync(path.join(dir, filename), content, 'utf-8'); }
function validPayload(): Record<string, unknown> { return { courseTitle: 'Introduction to TypeScript', gameFormat: 'quiz', topics: [{ topicTitle: 'Variables', topicSummary: 'Learn about variables' }] }; }

let tmpDir: string;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'course-loader-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

describe('loadCourses — valid input', () => {
  it('adds the course with correct fields for a valid JSON file', () => {
    writeJson(tmpDir, 'intro-ts.json', validPayload());
    const result = loadCourses(tmpDir);
    expect(result.size).toBe(1);
    const course = result.get('intro-ts');
    expect(course!.courseId).toBe('intro-ts');
    expect(course!.courseTitle).toBe('Introduction to TypeScript');
  });
});

describe('loadCourses — courseTitle validation', () => {
  it('skips the file when courseTitle is missing', () => { const p = validPayload(); delete p['courseTitle']; writeJson(tmpDir, 'no-title.json', p); expect(loadCourses(tmpDir).size).toBe(0); });
  it('skips the file when courseTitle exceeds 200 characters', () => { writeJson(tmpDir, 'long-title.json', { ...validPayload(), courseTitle: 'A'.repeat(201) }); expect(loadCourses(tmpDir).size).toBe(0); });
});

describe('loadCourses — topics validation', () => {
  it('skips the file when topics is missing', () => { const p = validPayload(); delete p['topics']; writeJson(tmpDir, 'no-topics.json', p); expect(loadCourses(tmpDir).size).toBe(0); });
  it('skips the file when topics is an empty array', () => { writeJson(tmpDir, 'empty-topics.json', { ...validPayload(), topics: [] }); expect(loadCourses(tmpDir).size).toBe(0); });
});

describe('loadCourses — topicSummary defaults', () => {
  it('defaults topicSummary to "" when absent', () => {
    writeJson(tmpDir, 'no-summary.json', { ...validPayload(), topics: [{ topicTitle: 'Variables' }] });
    const result = loadCourses(tmpDir);
    expect(result.get('no-summary')!.topics[0].topicSummary).toBe('');
  });
});

describe('loadCourses — malformed files', () => {
  it('skips a file with invalid JSON syntax', () => { writeRaw(tmpDir, 'bad-json.json', '{ this is not valid json }'); expect(loadCourses(tmpDir).size).toBe(0); });
});

describe('validateCourseConfig — valid input', () => {
  it('returns a Course object for a valid payload', () => {
    const result = validateCourseConfig('intro-ts', validPayload());
    expect(result).not.toBeNull();
    expect(result!.courseId).toBe('intro-ts');
  });
  it('returns null for a non-object root value', () => {
    expect(validateCourseConfig('bad', null)).toBeNull();
  });
});
