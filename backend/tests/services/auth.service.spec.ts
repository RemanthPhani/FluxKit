import { authService } from '../../src/services/auth.service';
import { sessionRepository } from '../../src/repositories/session.repository';
import { db } from '../../src/config/db';
import { ValidationError, ConflictError } from '../../src/utils/errors';

beforeEach(() => { db.users.clear(); db.sessions.clear(); });

async function registerAlice() { return authService.register('alice@example.com', 'Alice', 'password123'); }

describe('authService.register', () => {
  it('creates and returns a user with correct fields', async () => {
    const user = await registerAlice();
    expect(user.email).toBe('alice@example.com');
    expect(user.passwordHash).not.toBe('password123');
  });
  it('throws ValidationError for an empty email', async () => {
    await expect(authService.register('', 'Alice', 'password123')).rejects.toBeInstanceOf(ValidationError);
  });
  it('throws ConflictError when the same email is registered twice', async () => {
    await registerAlice();
    await expect(authService.register('alice@example.com', 'Alice Two', 'different123')).rejects.toBeInstanceOf(ConflictError);
  });
});

describe('authService.login', () => {
  it('returns a session token and safe user object for a valid identifier', async () => {
    const result = await authService.login('alice@example.com');
    expect(typeof result.token).toBe('string');
    expect(result.user.email).toBe('alice@example.com');
    expect('passwordHash' in result.user).toBe(false);
  });
  it('throws ValidationError for an empty identifier', async () => {
    await expect(authService.login('')).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('authService.logout', () => {
  it('invalidates the session so findById returns undefined', async () => {
    const { token } = await authService.login('alice@example.com');
    expect(sessionRepository.findById(token)).toBeDefined();
    await authService.logout(token);
    expect(sessionRepository.findById(token)).toBeUndefined();
  });
});
