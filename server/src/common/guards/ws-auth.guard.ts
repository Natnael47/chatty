import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { WsException } from '@nestjs/websockets';
import * as jwt from 'jsonwebtoken';
import { Socket } from 'socket.io';

interface JwtPayload {
  sub: string;
  username: string;
  roles: string[];
  iat: number;
  exp: number;
}

interface AuthenticatedSocket extends Socket {
  user?: JwtPayload;
}

@Injectable()
export class WsAuthGuard implements CanActivate {
  private readonly logger = new Logger(WsAuthGuard.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // Check if the event is marked as public
    const isPublic = this.reflector.get<boolean>(
      'isPublic',
      context.getHandler(),
    );
    if (isPublic) {
      return true;
    }

    const client = context.switchToWs().getClient<AuthenticatedSocket>();
    const token = this.extractTokenFromSocket(client);

    if (!token) {
      this.logger.warn('WebSocket authentication failed: No token provided');
      throw new WsException('Authentication required');
    }

    try {
      const secret =
        this.configService.get<string>('JWT_SECRET') ?? 'default-secret';
      const payload = jwt.verify(token, secret) as JwtPayload;

      // Attach user to socket
      client.user = payload;

      this.logger.log(`WebSocket authenticated: ${payload.username}`);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid token';
      this.logger.warn(`WebSocket authentication failed: ${message}`);
      throw new WsException('Invalid authentication token');
    }
  }

  private extractTokenFromSocket(client: Socket): string | undefined {
    // Try to extract from auth handshake
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string') {
      return authToken;
    }

    // Try to extract from query params
    const queryToken = client.handshake.query?.token;
    if (typeof queryToken === 'string') {
      return queryToken;
    }

    // Try to extract from headers
    const authHeader = client.handshake.headers?.authorization;
    if (typeof authHeader === 'string') {
      const [type, token] = authHeader.split(' ');
      if (type === 'Bearer') {
        return token;
      }
    }

    return undefined;
  }
}
