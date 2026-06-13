import { Global, Module } from '@nestjs/common';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { WebsocketExceptionFilter } from './filters/websocket-exception.filter';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { WsAuthGuard } from './guards/ws-auth.guard';
import { CacheInterceptor } from './interceptors/cache.interceptor';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { TransformInterceptor } from './interceptors/transform.interceptor';
import { CorsMiddleware } from './middleware/cors.middleware';
import { RateLimitMiddleware } from './middleware/rate-limit.middleware';
import { ParseObjectIdPipe } from './pipes/parse-object-id.pipe';
import { ValidationPipe } from './pipes/validation.pipe';

@Global()
@Module({
  providers: [
    // Filters
    HttpExceptionFilter,
    WebsocketExceptionFilter,
    AllExceptionsFilter,
    // Pipes
    ValidationPipe,
    ParseObjectIdPipe,
    // Middleware
    RateLimitMiddleware,
    CorsMiddleware,
    // Interceptors
    LoggingInterceptor,
    TransformInterceptor,
    CacheInterceptor,
    // Guards
    AuthGuard,
    RolesGuard,
    WsAuthGuard,
  ],
  exports: [
    // Filters
    HttpExceptionFilter,
    WebsocketExceptionFilter,
    AllExceptionsFilter,
    // Pipes
    ValidationPipe,
    ParseObjectIdPipe,
    // Middleware
    RateLimitMiddleware,
    CorsMiddleware,
    // Interceptors
    LoggingInterceptor,
    TransformInterceptor,
    CacheInterceptor,
    // Guards
    AuthGuard,
    RolesGuard,
    WsAuthGuard,
  ],
})
export class CommonModule {}
