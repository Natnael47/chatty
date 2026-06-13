import { Module, Global } from '@nestjs/common';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { WebsocketExceptionFilter } from './filters/websocket-exception.filter';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { ValidationPipe } from './pipes/validation.pipe';
import { ParseObjectIdPipe } from './pipes/parse-object-id.pipe';

@Global()
@Module({
  providers: [
    HttpExceptionFilter,
    WebsocketExceptionFilter,
    AllExceptionsFilter,
    ValidationPipe,
    ParseObjectIdPipe,
  ],
  exports: [
    HttpExceptionFilter,
    WebsocketExceptionFilter,
    AllExceptionsFilter,
    ValidationPipe,
    ParseObjectIdPipe,
  ],
})
export class CommonModule {}