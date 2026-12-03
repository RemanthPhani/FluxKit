import { authService } from '../../src/services/auth.service';
import { sessionRepository } from '../../src/repositories/session.repository';
import { db } from '../../src/config/db';
import { ValidationError, ConflictError } from '../../src/utils/errors';

beforeEach(() => { db.users.clear(); db.sessions.clear(); });

async function registerAlice() { return authService.register('alice@example.com', 'Alice', 'password123'); }

describe('authService.register', () => {
  it('creates and returns user with correct fields', async () => { const user = await registerAlice(); expect(user.email).toBe('alice@example.com'); expect(user.passwordHash).not.toBe('password123'); });
  it('throws ValidationError for empty email', async () => { await expect(authService.register('', 'Alice', 'password123')).rejects.toBeInstanceOf(ValidationError); });
  it('throws ValidationError for password shorter than 8 characters', async () => { await expect(authService.register('a@b.com', 'Alice', 'short')).rejects.toBeInstanceOf(ValidationError); });
  it('throws ConflictError when email already registered', async () => { await registerAlice(); await expect(authService.register('alice@example.com', 'Alice Two', 'different123')).rejects.toBeInstanceOf(ConflictError); });
});

describe('authService.login', () => {
  it('returns token and user (without passwordHash) on success', async () => {
    await registerAlice();
    const result = await authService.login('alice@example.com');
    expect(result.token).toBeDefined();
    expect('passwordHash' in result.user).toBe(false);
  });
  it('auto-creates account for unknown identifier', async () => {
    const result = await authService.login('newuser@example.com');
    expect(result.token).toBeDefined();
  });
});

describe('authService.logout', () => {
  it('invalidates the session so findById returns undefined', async () => {
    await registerAlice();
    const { token } = await authService.login('alice@example.com');
    expect(sessionRepository.findById(token)).toBeDefined();
    await authService.logout(token);
    expect(sessionRepository.findById(token)).toBeUndefined();
  });
});
