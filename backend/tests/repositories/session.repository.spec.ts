import { sessionRepository } from '../../src/repositories/session.repository';
import { db } from '../../src/config/db';

beforeEach(() => { db.sessions.clear(); });

describe('sessionRepository.findById', () => {
  it('returns undefined for an invalidated session', () => {
    const s = sessionRepository.create('user-1');
    sessionRepository.invalidate(s.id);
    expect(sessionRepository.findById(s.id)).toBeUndefined();
  });
  it('returns active session', () => {
    const s = sessionRepository.create('user-1');
    expect(sessionRepository.findById(s.id)).toEqual(s);
  });
});

describe('sessionRepository.create', () => {
  it('returns session with generated id and userId', () => {
    const s = sessionRepository.create('user-1');
    expect(typeof s.id).toBe('string');
    expect(s.userId).toBe('user-1');
    expect(s.invalidatedAt).toBeUndefined();
  });
});

describe('sessionRepository.invalidate', () => {
  it('sets invalidatedAt and returns updated session', () => {
    const s = sessionRepository.create('user-1');
    const result = sessionRepository.invalidate(s.id);
    expect(result!.invalidatedAt).toBeDefined();
  });
  it('returns undefined for unknown id', () => { expect(sessionRepository.invalidate('nonexistent')).toBeUndefined(); });
});

describe('sessionRepository.delete', () => {
  it('removes the session and returns true', () => {
    const s = sessionRepository.create('user-1');
    expect(sessionRepository.delete(s.id)).toBe(true);
    expect(sessionRepository.findAll()).toHaveLength(0);
  });
  it('returns false for unknown id', () => { expect(sessionRepository.delete('nonexistent')).toBe(false); });
});
