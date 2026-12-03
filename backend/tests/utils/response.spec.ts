import { formatError, formatSuccess } from '../../src/utils/response';

describe('formatSuccess', () => {
  it('wraps a plain object in a data envelope', () => { expect(formatSuccess({ id: '1' })).toEqual({ data: { id: '1' } }); });
  it('result does not contain an error key', () => { expect(formatSuccess({ id: '1' })).not.toHaveProperty('error'); });
});

describe('formatError', () => {
  it('returns error envelope with code and message', () => {
    expect(formatError('NOT_FOUND', 'Player not found.')).toEqual({ error: { code: 'NOT_FOUND', message: 'Player not found.' } });
  });
  it('result does not contain a data key', () => { expect(formatError('AUTH_FAILED', 'Invalid credentials.')).not.toHaveProperty('data'); });
});
