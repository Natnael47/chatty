import { registerAs } from '@nestjs/config';
import { env } from './env';

export default registerAs('socket', () => ({
  cors: {
    origin: env.SOCKET_CORS_ORIGIN.split(','),
    credentials: true,
  },
  adminUI: {
    enabled: env.SOCKET_ADMIN_UI,
  },
  connectionTimeout: 10000,
  pingInterval: 10000,
  pingTimeout: 5000,
}));
