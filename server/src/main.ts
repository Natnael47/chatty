import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { ValidationPipe } from './common/pipes/validation.pipe';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Global Prefix
  const apiPrefix = configService.get<string>('API_PREFIX') ?? 'api/v1';
  app.setGlobalPrefix(apiPrefix);

  // Global Filters
  app.useGlobalFilters(new AllExceptionsFilter(), new HttpExceptionFilter());

  // Global Pipes
  app.useGlobalPipes(new ValidationPipe());

  // Global Interceptors
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // CORS
  const corsOrigin = configService.get<string>('CORS_ORIGIN') ?? '*';
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(','),
    credentials: true,
  });

  // Swagger Documentation
  const swaggerEnabled = configService.get<boolean>('SWAGGER_ENABLED') ?? true;
  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(configService.get<string>('SWAGGER_TITLE') ?? 'Chatty API')
      .setDescription(
        configService.get<string>('SWAGGER_DESCRIPTION') ??
          'Real-time chat application API documentation',
      )
      .setVersion(configService.get<string>('SWAGGER_VERSION') ?? '1.0')
      .addBearerAuth()
      .addTag('Authentication')
      .addTag('Users')
      .addTag('Chat')
      .addServer(
        `http://localhost:${configService.get<number>('PORT') ?? 3000}`,
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    const swaggerPath = configService.get<string>('SWAGGER_PATH') ?? 'api/docs';
    SwaggerModule.setup(swaggerPath, app, document);
  }

  const port = configService.get<number>('PORT') ?? 3000;
  await app.listen(port);

  Logger.log(`🚀 Server running on http://localhost:${port}`);
  Logger.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
  Logger.log(`🔌 WebSocket: ws://localhost:${port}/chat`);
}

void bootstrap();
