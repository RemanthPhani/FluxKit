import { userRepository } from '../../src/repositories/user.repository';
import { db } from '../../src/config/db';
import type { User } from '../../src/models/user.model';

beforeEach(() => { db.users.clear(); });

function seedUser(overrides: Partial<Omit<User, 'id'>> = {}): User {
  return userRepository.create({ email: 'alice@example.com', displayName: 'Alice', passwordHash: 'hash-abc', ...overrides });
}

describe('userRepository.findByEmail', () => {
  it('returns the matching user for an exact email match', () => {
    const user = seedUser({ email: 'alice@example.com' });
    expect(userRepository.findByEmail('alice@example.com')).toEqual(user);
  });
  it('is case-insensitive', () => {
    const user = seedUser({ email: 'alice@example.com' });
    expect(userRepository.findByEmail('ALICE@EXAMPLE.COM')).toEqual(user);
  });
  it('returns undefined for an unregistered email', () => { expect(userRepository.findByEmail('nobody@example.com')).toBeUndefined(); });
});

describe('userRepository.create', () => {
  it('stores and returns the user with a generated id', () => {
    const created = seedUser();
    expect(typeof created.id).toBe('string');
    expect(userRepository.findById(created.id)).toEqual(created);
  });
});

describe('userRepository.update', () => {
  it('updates specified fields', () => {
    const user = seedUser();
    const updated = userRepository.update(user.id, { displayName: 'Alice Updated' });
    expect(updated!.displayName).toBe('Alice Updated');
  });
  it('returns undefined for unknown id', () => { expect(userRepository.update('nonexistent', { displayName: 'Ghost' })).toBeUndefined(); });
});

describe('userRepository.delete', () => {
  it('removes the user and returns true', () => {
    const user = seedUser();
    expect(userRepository.delete(user.id)).toBe(true);
    expect(userRepository.findById(user.id)).toBeUndefined();
  });
  it('returns false for unknown id', () => { expect(userRepository.delete('nonexistent')).toBe(false); });
});
