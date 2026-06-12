import { registerAs } from '@nestjs/config';
import { env } from './env';

export default registerAs('database', () => ({
  uri: env.NODE_ENV === 'test' ? env.MONGODB_TEST_URI : env.MONGODB_URI,
  testUri: env.MONGODB_TEST_URI,
}));
