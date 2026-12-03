import { createHash } from 'crypto';

import { userRepository } from '../repositories/user.repository';
import { sessionRepository } from '../repositories/session.repository';
import { ValidationError, AuthenticationError, ConflictError } from '../utils/errors';
import type { Session } from '../models/session.model';
import type { User } from '../models/user.model';

const EMAIL_MAX_LENGTH = 254;
const DISPLAY_NAME_MIN_LENGTH = 1;
const DISPLAY_NAME_MAX_LENGTH = 50;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

function validateRegistrationInputs(email: string, displayName: string, password: string): void {
  if (!email || email.length > EMAIL_MAX_LENGTH) {
    throw new ValidationError(`Email must be between 1 and ${EMAIL_MAX_LENGTH} characters.`);
  }
  const trimmedDisplayName = displayName.trim();
  if (trimmedDisplayName.length < DISPLAY_NAME_MIN_LENGTH || trimmedDisplayName.length > DISPLAY_NAME_MAX_LENGTH) {
    throw new ValidationError(`Display name must be between ${DISPLAY_NAME_MIN_LENGTH} and ${DISPLAY_NAME_MAX_LENGTH} characters.`);
  }
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    throw new ValidationError(`Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`);
  }
}

export const authService = {
  async register(email: string, displayName: string, password: string): Promise<User> {
    validateRegistrationInputs(email, displayName, password);
    const existing = userRepository.findByEmail(email);
    if (existing !== undefined) {
      throw new ConflictError('An account with that email address already exists.');
    }
    const passwordHash = hashPassword(password);
    return userRepository.create({ email: email.toLowerCase(), displayName: displayName.trim(), passwordHash });
  },

  async login(identifier: string): Promise<{ token: string; user: Omit<User, 'passwordHash'> }> {
    const normalised = identifier.trim();
    if (!normalised) {
      throw new ValidationError('Please enter a name or email to continue.');
    }
    let user = userRepository.findByEmail(normalised);
    if (user === undefined) {
      user = userRepository.create({ email: normalised.toLowerCase(), displayName: normalised, passwordHash: '' });
    }
    const session: Session = sessionRepository.create(user.id);
    const { passwordHash: _omitted, ...safeUser } = user;
    return { token: session.id, user: safeUser };
  },

  async logout(token: string): Promise<void> {
    sessionRepository.invalidate(token);
  },
};

// Keep AuthenticationError imported (used by other consumers).
export { AuthenticationError };
