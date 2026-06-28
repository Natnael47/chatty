import { z } from 'zod';

const envSchema = z.object({
  // Application
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3000),
  APP_NAME: z.string().default('Chatty'),
  APP_VERSION: z.string().default('1.0.0'),
  API_PREFIX: z.string().default('api/v1'),

  // Database (MongoDB)
  MONGODB_URI: z
    .string()
    .min(1, 'MongoDB URI is required')
    .default('mongodb://localhost:27017/chatty'),
  MONGODB_TEST_URI: z.string().default('mongodb://localhost:27017/chatty_test'),

  // Redis
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_DB: z.coerce.number().default(0),
  REDIS_CACHE_TTL: z.coerce.number().default(3600),
  REDIS_ENABLED: z.coerce.boolean().default(false),

  // JWT Authentication
  JWT_SECRET: z
    .string()
    .min(32, 'JWT secret must be at least 32 characters')
    .default('your-super-secret-jwt-key-change-in-production'),
  JWT_EXPIRATION: z.string().default('1d'),
  JWT_REFRESH_SECRET: z.string().default('your-refresh-secret-key-change'),
  JWT_REFRESH_EXPIRATION: z.string().default('7d'),

  // Socket.IO
  SOCKET_CORS_ORIGIN: z.string().default('http://localhost:5173'),
  SOCKET_ADMIN_UI: z.coerce.boolean().default(false),

  // Rate Limiting - General API (milliseconds)
  THROTTLE_TTL: z.coerce.number().default(60000),
  THROTTLE_LIMIT: z.coerce.number().default(30),

  // Rate Limiting - Auth endpoints (milliseconds)
  THROTTLE_AUTH_TTL: z.coerce.number().default(60000),
  THROTTLE_AUTH_LIMIT: z.coerce.number().default(5),

  // Rate Limiting - WebSocket (milliseconds)
  THROTTLE_WS_TTL: z.coerce.number().default(10000),
  THROTTLE_WS_LIMIT: z.coerce.number().default(20),

  // File Upload
  MAX_FILE_SIZE: z.coerce.number().default(10485760),
  UPLOAD_DIR: z.string().default('./uploads'),
  ALLOWED_FILE_TYPES: z.string().default('jpg,jpeg,png,gif,mp4,pdf,doc,docx'),

  // Bull Queue
  BULL_REDIS_HOST: z.string().default('localhost'),
  BULL_REDIS_PORT: z.coerce.number().default(6379),
  BULL_REDIS_PASSWORD: z.string().optional().default(''),
  BULL_QUEUE_PREFIX: z.string().default('chatty'),

  // Swagger
  SWAGGER_TITLE: z.string().default('Chatty API'),
  SWAGGER_DESCRIPTION: z
    .string()
    .default('Real-time chat application API documentation'),
  SWAGGER_VERSION: z.string().default('1.0'),
  SWAGGER_PATH: z.string().default('api/docs'),
  SWAGGER_ENABLED: z.coerce.boolean().default(true),

  // Cron Jobs
  MESSAGE_CLEANUP_CRON: z.string().default('0 0 * * *'),
  MESSAGE_RETENTION_DAYS: z.coerce.number().default(30),
  STATS_CRON: z.string().default('0 */6 * * *'),

  // Logging
  LOG_LEVEL: z
    .enum(['error', 'warn', 'info', 'debug', 'verbose'])
    .default('info'),

  // CORS
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  CORS_METHODS: z.string().default('GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS'),
});

export type EnvType = z.infer<typeof envSchema>;

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error(
    '❌ Invalid environment variables:',
    JSON.stringify(parsedEnv.error.issues, null, 2),
  );
  process.exit(1);
}

export const env: EnvType = parsedEnv.data;
