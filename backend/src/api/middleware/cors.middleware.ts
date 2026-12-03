import cors from 'cors';

const rawOrigins: string = process.env.ALLOWED_ORIGINS ?? '';
const allowedOrigins: string[] = rawOrigins.split(',').map((origin) => origin.trim()).filter((origin) => origin.length > 0);

export const corsMiddleware = cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : false,
});
