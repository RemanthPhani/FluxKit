import { AppError, AuthenticationError, ConflictError, NotFoundError, ValidationError } from '../../src/utils/errors';

describe('AppError', () => {
  const error = new AppError('CUSTOM_CODE', 'Something went wrong.', 500);
  it('is an instance of Error', () => { expect(error).toBeInstanceOf(Error); });
  it('stores the correct code', () => { expect(error.code).toBe('CUSTOM_CODE'); });
  it('stores the correct statusCode', () => { expect(error.statusCode).toBe(500); });
  it('preserves the message', () => { expect(error.message).toBe('Something went wrong.'); });
});

describe('ValidationError', () => {
  const error = new ValidationError('Name is required.');
  it('is an instance of AppError', () => { expect(error).toBeInstanceOf(AppError); });
  it('has statusCode 400', () => { expect(error.statusCode).toBe(400); });
  it('has code VALIDATION_ERROR', () => { expect(error.code).toBe('VALIDATION_ERROR'); });
});

describe('AuthenticationError', () => {
  it('has statusCode 401 and code AUTH_FAILED', () => {
    const error = new AuthenticationError('Invalid credentials.');
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('AUTH_FAILED');
  });
  it('uses default message', () => { expect(new AuthenticationError().message).toBe('Authentication failed.'); });
});

describe('NotFoundError', () => {
  const error = new NotFoundError('Player not found.');
  it('has statusCode 404', () => { expect(error.statusCode).toBe(404); });
  it('has code NOT_FOUND', () => { expect(error.code).toBe('NOT_FOUND'); });
});

describe('ConflictError', () => {
  const error = new ConflictError('Email already in use.');
  it('has statusCode 409', () => { expect(error.statusCode).toBe(409); });
  it('has code CONFLICT', () => { expect(error.code).toBe('CONFLICT'); });
});
