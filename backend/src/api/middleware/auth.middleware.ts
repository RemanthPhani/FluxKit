import type { Request, Response, NextFunction } from 'express';
import { sessionRepository } from '../../repositories/session.repository';
import { formatError } from '../../utils/response';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json(formatError('UNAUTHENTICATED', 'Authentication required.'));
    return;
  }
  const token = authHeader.slice('Bearer '.length);
  const session = sessionRepository.findById(token);
  if (session === undefined) {
    res.status(401).json(formatError('UNAUTHENTICATED', 'Authentication required.'));
    return;
  }
  req.userId = session.userId;
  next();
};
