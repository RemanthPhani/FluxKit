import type { Request, Response, NextFunction } from 'express';
import { authService } from '../../services/auth.service';
import { formatSuccess } from '../../utils/response';

export const registerHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, displayName, password } = req.body as { email: string; displayName: string; password: string };
    await authService.register(email, displayName, password);
    res.status(201).json(formatSuccess({ message: 'Account created.' }));
  } catch (err) { next(err); }
};

export const loginHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body as { email: string };
    const { token, user } = await authService.login(email);
    res.status(200).json(formatSuccess({ token, user }));
  } catch (err) { next(err); }
};

export const logoutHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = (req.headers.authorization as string).slice('Bearer '.length);
    await authService.logout(token);
    res.status(200).json(formatSuccess({ message: 'Logged out.' }));
  } catch (err) { next(err); }
};
