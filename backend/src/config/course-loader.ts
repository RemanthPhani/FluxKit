import * as fs from 'fs';
import * as path from 'path';

import type { Course, Topic } from '../models/course.model';

export const courseMap: Map<string, Course> = new Map();

export function initCourses(): void {
  const dir = process.env['COURSES_CONFIG_DIR'];
  if (!dir) {
    console.warn('[CourseLoader] COURSES_CONFIG_DIR is not set — no courses loaded.');
    return;
  }
  const loaded = loadCourses(dir);
  for (const [id, course] of loaded) {
    courseMap.set(id, course);
  }
  console.log(`[CourseLoader] Loaded ${courseMap.size} course(s) from "${dir}".`);
}

export function loadCourses(dir: string): Map<string, Course> {
  const result = new Map<string, Course>();
  let entries: string[];
  try {
    entries = fs.readdirSync(dir);
  } catch (err) {
    console.error(`[CourseLoader] Cannot read directory "${dir}": ${(err as Error).message}`);
    return result;
  }
  const jsonFiles = entries.filter((f) => f.endsWith('.json'));
  for (const file of jsonFiles) {
    const filePath = path.join(dir, file);
    const courseId = path.basename(file, '.json');
    let raw: string;
    try {
      raw = fs.readFileSync(filePath, 'utf-8');
    } catch (err) {
      console.error(`[CourseLoader] "${file}": cannot read file — ${(err as Error).message}`);
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      console.error(`[CourseLoader] "${file}": invalid JSON syntax — skipping.`);
      continue;
    }
    const course = validateCourseConfig(courseId, parsed);
    if (course !== null) {
      result.set(courseId, course);
    }
  }
  return result;
}

export function validateCourseConfig(courseId: string, raw: unknown): Course | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    console.error(`[CourseLoader] "${courseId}": root value must be a JSON object — skipping.`);
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj['courseTitle'] !== 'string' || obj['courseTitle'].trim() === '') {
    console.error(`[CourseLoader] "${courseId}": missing or empty required field "courseTitle" — skipping.`);
    return null;
  }
  if (obj['courseTitle'].length > 200) {
    console.error(`[CourseLoader] "${courseId}": "courseTitle" exceeds 200 characters — skipping.`);
    return null;
  }
  if (typeof obj['gameFormat'] !== 'string' || obj['gameFormat'].trim() === '') {
    console.error(`[CourseLoader] "${courseId}": missing or empty required field "gameFormat" — skipping.`);
    return null;
  }
  if (!Array.isArray(obj['topics'])) {
    console.error(`[CourseLoader] "${courseId}": missing or non-array required field "topics" — skipping.`);
    return null;
  }
  const topicsArray = obj['topics'] as unknown[];
  if (topicsArray.length < 1 || topicsArray.length > 100) {
    console.error(`[CourseLoader] "${courseId}": "topics" must contain 1–100 items (found ${topicsArray.length}) — skipping.`);
    return null;
  }
  const topics: Topic[] = [];
  for (let i = 0; i < topicsArray.length; i++) {
    const topic = validateTopic(courseId, i, topicsArray[i]);
    if (topic === null) return null;
    topics.push(topic);
  }
  return { courseId, courseTitle: obj['courseTitle'], topics, gameFormat: obj['gameFormat'] };
}

function validateTopic(courseId: string, index: number, raw: unknown): Topic | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    console.error(`[CourseLoader] "${courseId}": topics[${index}] must be an object — skipping course.`);
    return null;
  }
  const t = raw as Record<string, unknown>;
  if (typeof t['topicTitle'] !== 'string' || t['topicTitle'].trim() === '') {
    console.error(`[CourseLoader] "${courseId}": topics[${index}].topicTitle is missing or empty — skipping course.`);
    return null;
  }
  if (t['topicTitle'].length > 200) {
    console.error(`[CourseLoader] "${courseId}": topics[${index}].topicTitle exceeds 200 characters — skipping course.`);
    return null;
  }
  let topicSummary = '';
  if (t['topicSummary'] !== undefined) {
    if (typeof t['topicSummary'] !== 'string') {
      console.error(`[CourseLoader] "${courseId}": topics[${index}].topicSummary must be a string — skipping course.`);
      return null;
    }
    if (t['topicSummary'].length > 2000) {
      console.error(`[CourseLoader] "${courseId}": topics[${index}].topicSummary exceeds 2000 characters — skipping course.`);
      return null;
    }
    topicSummary = t['topicSummary'];
  }
  return { topicTitle: t['topicTitle'], topicSummary };
}
