import { sessionRepository } from '../../src/repositories/session.repository';
import { db } from '../../src/config/db';

beforeEach(() => { db.sessions.clear(); });

function seedSession(userId = 'user-1') { return sessionRepository.create(userId); }

describe('sessionRepository.findById', () => {
  it('returns active session', () => { const s = seedSession(); expect(sessionRepository.findById(s.id)).toEqual(s); });
  it('returns undefined for unknown id', () => { expect(sessionRepository.findById('nonexistent')).toBeUndefined(); });
  it('returns undefined for invalidated session', () => { const s = seedSession(); sessionRepository.invalidate(s.id); expect(sessionRepository.findById(s.id)).toBeUndefined(); });
});

describe('sessionRepository.create', () => {
  it('creates session with userId', () => { const s = seedSession('user-1'); expect(s.userId).toBe('user-1'); expect(s.id).toBeDefined(); });
  it('does not set invalidatedAt on fresh session', () => { expect(seedSession().invalidatedAt).toBeUndefined(); });
});

describe('sessionRepository.invalidate', () => {
  it('sets invalidatedAt', () => { const s = seedSession(); const result = sessionRepository.invalidate(s.id); expect(result!.invalidatedAt).toBeDefined(); });
  it('returns undefined for unknown id', () => { expect(sessionRepository.invalidate('nonexistent')).toBeUndefined(); });
});

describe('sessionRepository.delete', () => {
  it('removes session and returns true', () => { const s = seedSession(); expect(sessionRepository.delete(s.id)).toBe(true); });
  it('returns false for unknown id', () => { expect(sessionRepository.delete('nonexistent')).toBe(false); });
});
