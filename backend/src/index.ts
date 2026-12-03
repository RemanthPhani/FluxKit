/**
 * FluxKit backend entry point.
 */
import 'dotenv/config';

import { app } from './app';

import { initVehicleConfig } from './config/vehicle-config-loader';
initVehicleConfig();

import { initCourses } from './config/course-loader';
initCourses();

import { seed } from './config/seed';
seed();

const PORT: number = parseInt(process.env['PORT'] ?? '3000', 10);

app.listen(PORT, (): void => {
  console.log(`Server running on port ${PORT}`);
});
