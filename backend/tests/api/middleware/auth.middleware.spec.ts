import type { Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../../../src/api/middleware/auth.middleware';

jest.mock('../../../src/repositories/session.repository', () => ({ sessionRepository: { findById: jest.fn() } }));

import { sessionRepository } from '../../../src/repositories/session.repository';
const mockFindById = sessionRepository.findById as jest.MockedFunction<typeof sessionRepository.findById>;

function makeReq(authorization?: string): Partial<Request> { return { headers: authorization ? { authorization } : {}, userId: undefined }; }
function makeRes(): { status: jest.Mock; json: jest.Mock } { const res = { status: jest.fn(), json: jest.fn() }; res.status.mockReturnValue(res); return res; }

describe('authMiddleware', () => {
  let next: jest.MockedFunction<NextFunction>;
  beforeEach(() => { next = jest.fn(); mockFindById.mockReset(); });

  it('responds 401 when Authorization header absent', () => {
    authMiddleware(makeReq() as Request, makeRes() as unknown as Response, next);
    expect(next).not.toHaveBeenCalled();
  });

  it('attaches userId and calls next() for a valid token', () => {
    mockFindById.mockReturnValue({ id: 'token', userId: 'user-123', createdAt: '2024-01-01T00:00:00.000Z' });
    const req = makeReq('Bearer token');
    authMiddleware(req as Request, makeRes() as unknown as Response, next);
    expect((req as Request).userId).toBe('user-123');
    expect(next).toHaveBeenCalledWith();
  });

  it('responds 401 for unknown token', () => {
    mockFindById.mockReturnValue(undefined);
    const res = makeRes();
    authMiddleware(makeReq('Bearer unknowntoken') as Request, res as unknown as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
