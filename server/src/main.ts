import { Logger, LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { ValidationPipe } from './common/pipes/validation.pipe';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  const logLevels: LogLevel[] =
    env.NODE_ENV === 'production'
      ? ['error', 'warn', 'log']
      : ['error', 'warn', 'log', 'debug', 'verbose'];

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: logLevels,
    bodyParser: true,
  });

  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // ============================================
  // Global Prefix
  // ============================================
  const apiPrefix = configService.get<string>('API_PREFIX') ?? 'api/v1';
  app.setGlobalPrefix(apiPrefix);

  // ============================================
  // Rate Limiting - Handled by APP_GUARD in AppModule
  // ============================================
  logger.log(
    `🛡️ Rate limiting enabled: ${env.THROTTLE_LIMIT} requests per ${env.THROTTLE_TTL / 1000}s`,
  );

  // ============================================
  // Global Filters
  // ============================================
  app.useGlobalFilters(new AllExceptionsFilter(), new HttpExceptionFilter());

  // ============================================
  // Global Pipes
  // ============================================
  app.useGlobalPipes(new ValidationPipe());

  // ============================================
  // Global Interceptors
  // ============================================
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // ============================================
  // CORS
  // ============================================
  const corsOrigin = configService.get<string>('CORS_ORIGIN') ?? '*';
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(','),
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Correlation-Id',
      'Accept',
      'Origin',
    ],
    exposedHeaders: [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'X-Correlation-Id',
      'Retry-After',
    ],
  });

  // ============================================
  // Static Assets
  // ============================================
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  });

  // ============================================
  // Swagger Documentation
  // ============================================
  const swaggerEnabled = configService.get<boolean>('SWAGGER_ENABLED') ?? true;
  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(configService.get<string>('SWAGGER_TITLE') ?? 'Chatty API')
      .setDescription(
        configService.get<string>('SWAGGER_DESCRIPTION') ??
          'Real-time chat application API documentation',
      )
      .setVersion(configService.get<string>('SWAGGER_VERSION') ?? '1.0')
      .setContact('Chatty Team', 'https://github.com/chatty', 'team@chatty.com')
      .setLicense('MIT', 'https://opensource.org/licenses/MIT')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          description: 'Enter JWT token',
          in: 'header',
        },
        'JWT-auth',
      )
      .addTag('Health', 'Health check endpoints')
      .addTag('Authentication', 'Auth endpoints (login, register, refresh)')
      .addTag('Users', 'User management endpoints')
      .addTag('Chat', 'Chat & messaging endpoints')
      .addTag('Upload', 'File upload endpoints')
      .addServer(
        `http://localhost:${configService.get<number>('PORT') ?? 3000}`,
        'Local',
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    const swaggerPath = configService.get<string>('SWAGGER_PATH') ?? 'api/docs';
    SwaggerModule.setup(swaggerPath, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        docExpansion: 'none',
        filter: true,
        showRequestDuration: true,
      },
      customSiteTitle: 'Chatty API Documentation',
    });

    logger.log(
      `📚 Swagger docs available at: http://localhost:${configService.get<number>('PORT')}/${swaggerPath}`,
    );
  }

  // ============================================
  // Start Server
  // ============================================
  const port = configService.get<number>('PORT') ?? 3000;
  await app.listen(port, '0.0.0.0');

  // ============================================
  // Startup Logs
  // ============================================
  const divider = '═'.repeat(50);
  logger.log(divider);
  logger.log(`🚀 ${env.APP_NAME} v${env.APP_VERSION} is running`);
  logger.log(`📍 URL: http://localhost:${port}`);
  logger.log(`📍 API: http://localhost:${port}/${apiPrefix}`);
  if (swaggerEnabled) {
    logger.log(
      `📚 Docs: http://localhost:${port}/${configService.get<string>('SWAGGER_PATH') ?? 'api/docs'}`,
    );
  }
  logger.log(`🔌 WebSocket: ws://localhost:${port}/chat`);
  logger.log(`🌍 Environment: ${env.NODE_ENV}`);
  logger.log(`📦 MongoDB: ${configService.get<string>('database.uri')}`);
  logger.log(
    `💾 Redis: ${env.REDIS_ENABLED ? `redis://${env.REDIS_HOST}:${env.REDIS_PORT}` : 'Disabled (using in-memory)'}`,
  );
  logger.log(
    `🛡️ Rate Limit: ${env.THROTTLE_LIMIT} req/${env.THROTTLE_TTL / 1000}s`,
  );
  logger.log(divider);
}

void bootstrap();
