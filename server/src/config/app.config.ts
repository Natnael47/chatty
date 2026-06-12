import { registerAs } from '@nestjs/config';
import { env } from './env';

export default registerAs('app', () => ({
  nodeEnv: env.NODE_ENV,
  port: env.PORT,
  name: env.APP_NAME,
  version: env.APP_VERSION,
  apiPrefix: env.API_PREFIX,
  logLevel: env.LOG_LEVEL,
  cors: {
    origin: env.CORS_ORIGIN.split(','),
    methods: env.CORS_METHODS.split(','),
  },
}));
