import cors from 'cors';

const rawOrigins: string = process.env.ALLOWED_ORIGINS ?? '';
const allowedOrigins: string[] = rawOrigins.split(',').map((o) => o.trim()).filter((o) => o.length > 0);

export const corsMiddleware = cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : false,
});
