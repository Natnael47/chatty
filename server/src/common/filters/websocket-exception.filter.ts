import {
  ArgumentsHost,
  Catch,
  HttpException,
  Logger,
} from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

interface WsErrorResponse {
  event: string;
  status: string;
  message: string;
  timestamp: string;
}

@Catch(WsException, HttpException)
export class WebsocketExceptionFilter extends BaseWsExceptionFilter {
  private readonly logger = new Logger(WebsocketExceptionFilter.name);

  catch(
    exception: WsException | HttpException,
    host: ArgumentsHost,
  ): void {
    const client = host.switchToWs().getClient<Socket>();
    const event = host.switchToWs().getPattern();
    const eventName = typeof event === 'string' ? event : 'unknown';

    let message: string;
    let status = 'error';

    if (exception instanceof WsException) {
      message = exception.message;
    } else if (exception instanceof HttpException) {
      message = exception.message;
      const httpStatus = exception.getStatus();
      if (httpStatus === 401) status = 'unauthorized';
      else if (httpStatus === 403) status = 'forbidden';
      else if (httpStatus === 429) status = 'rate_limited';
    } else {
      message = 'Internal server error';
    }

    const errorResponse: WsErrorResponse = {
      event: eventName,
      status,
      message,
      timestamp: new Date().toISOString(),
    };

    this.logger.warn(
      `⚠️ WebSocket Error [${eventName}]: ${message} (${status})`,
    );

    client.emit('exception', errorResponse);
  }
}