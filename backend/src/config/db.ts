import type { User } from '../models/user.model';
import type { Session } from '../models/session.model';
import type { LearnerProgress } from '../models/learner-progress.model';
import type { VehicleDesign } from '../models/vehicle-design.model';
import type { Order } from '../models/order.model';

export const db = {
  users: new Map<string, User>(),
  sessions: new Map<string, Session>(),
  learnerProgress: new Map<string, LearnerProgress>(),
  vehicleDesigns: new Map<string, VehicleDesign>(),
  orders: new Map<string, Order>(),
} as const;
