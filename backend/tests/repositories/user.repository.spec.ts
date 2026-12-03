import { userRepository } from '../../src/repositories/user.repository';
import { db } from '../../src/config/db';
import type { User } from '../../src/models/user.model';

beforeEach(() => { db.users.clear(); });

function seedUser(overrides: Partial<Omit<User, 'id'>> = {}): User {
  return userRepository.create({ email: 'alice@example.com', displayName: 'Alice', passwordHash: 'hash-abc', ...overrides });
}

describe('userRepository.findAll', () => {
  it('returns empty array when store is empty', () => { expect(userRepository.findAll()).toEqual([]); });
  it('returns all stored users', () => { const a = seedUser({ email: 'a@example.com' }); const b = seedUser({ email: 'b@example.com' }); expect(userRepository.findAll()).toHaveLength(2); });
});

describe('userRepository.findById', () => {
  it('returns matching user', () => { const user = seedUser(); expect(userRepository.findById(user.id)).toEqual(user); });
  it('returns undefined for unknown id', () => { expect(userRepository.findById('nonexistent')).toBeUndefined(); });
});

describe('userRepository.findByEmail', () => {
  it('returns matching user', () => { const user = seedUser(); expect(userRepository.findByEmail('alice@example.com')).toEqual(user); });
  it('is case-insensitive', () => { const user = seedUser(); expect(userRepository.findByEmail('ALICE@EXAMPLE.COM')).toEqual(user); });
  it('returns undefined for unregistered email', () => { seedUser(); expect(userRepository.findByEmail('nobody@example.com')).toBeUndefined(); });
});

describe('userRepository.create', () => {
  it('stores user and returns it with an id', () => { const created = seedUser(); expect(created.id).toBeDefined(); expect(created.email).toBe('alice@example.com'); });
  it('generates unique UUIDs', () => { const a = seedUser({ email: 'a@example.com' }); const b = seedUser({ email: 'b@example.com' }); expect(a.id).not.toBe(b.id); });
});

describe('userRepository.delete', () => {
  it('removes user and returns true', () => { const user = seedUser(); expect(userRepository.delete(user.id)).toBe(true); expect(userRepository.findById(user.id)).toBeUndefined(); });
  it('returns false for unknown id', () => { expect(userRepository.delete('nonexistent')).toBe(false); });
});
