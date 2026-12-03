import fc from 'fast-check';
import { formatSuccess, formatError } from '../../src/utils/response';

describe('Property 5: API Response Shape Invariant', () => {
  it('formatSuccess: data equals input and no error key for any value', () => {
    fc.assert(fc.property(fc.anything(), (v) => { const result = formatSuccess(v); return result.data === v && !('error' in result); }));
  });

  it('formatError: error.code and error.message correct, no data key', () => {
    fc.assert(fc.property(fc.string({ minLength: 1 }), fc.string({ minLength: 1 }), (code, message) => {
      const result = formatError(code, message);
      return result.error.code === code && result.error.message === message && !('data' in result);
    }));
  });
});
