import { createHash } from 'crypto';

import { userRepository } from '../repositories/user.repository';
import { learnerProgressRepository } from '../repositories/learner-progress.repository';
import { vehicleDesignRepository } from '../repositories/vehicle-design.repository';

const DEV_EMAIL = 'dev@fluxkit.dev';
const DEV_DISPLAY_NAME = 'Dev User';
const DEV_COURSE_ID = 'dev-course';
const LEVEL_COUNT = 3;

export function seed(): void {
  seedUser();
  seedLearnerProgress();
  seedVehicleDesign();
}

function seedUser(): void {
  const existing = userRepository.findByEmail(DEV_EMAIL);
  if (existing) return;

  const passwordHash = createHash('sha256').update('password123').digest('hex');
  userRepository.create({
    email: DEV_EMAIL,
    displayName: DEV_DISPLAY_NAME,
    passwordHash,
  });
  console.log('[seed] Dev user created:', DEV_EMAIL);
}

function seedLearnerProgress(): void {
  const devUser = userRepository.findByEmail(DEV_EMAIL);
  if (!devUser) {
    console.warn('[seed] Dev user not found; skipping LearnerProgress seed.');
    return;
  }

  const existing = learnerProgressRepository.findByUserAndCourse(devUser.id, DEV_COURSE_ID);
  if (existing) return;

  const now = new Date().toISOString();
  const levels = Array.from({ length: LEVEL_COUNT }, (_, index) => ({
    levelIndex: index,
    status: (index === 0 ? 'available' : 'locked') as 'available' | 'locked',
  }));

  learnerProgressRepository.create({
    userId: devUser.id,
    courseId: DEV_COURSE_ID,
    levels,
    courseCompleted: false,
    createdAt: now,
    updatedAt: now,
  });
  console.log('[seed] LearnerProgress created for dev user (courseId: %s)', DEV_COURSE_ID);
}

function seedVehicleDesign(): void {
  const devUser = userRepository.findByEmail(DEV_EMAIL);
  if (!devUser) {
    console.warn('[seed] Dev user not found; skipping VehicleDesign seed.');
    return;
  }

  const existing = vehicleDesignRepository.findByUser(devUser.id);
  if (existing) return;

  vehicleDesignRepository.create({
    userId: devUser.id,
    name: 'My design',
    parts: [
      { partName: 'Body', styleId: 'default', color: '#000000' },
      { partName: 'Wheels', styleId: 'default', color: '#000000' },
      { partName: 'Interior', styleId: 'default', color: '#000000' },
    ],
    savedAt: new Date().toISOString(),
  });
  console.log('[seed] VehicleDesign created for dev user.');
}
