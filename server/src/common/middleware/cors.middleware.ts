import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class CorsMiddleware implements NestMiddleware {
  private readonly logger = new Logger(CorsMiddleware.name);
  private readonly allowedOrigins: string[];
  private readonly allowedMethods: string[];

  constructor(private readonly configService: ConfigService) {
    const origins = this.configService.get<string>('CORS_ORIGIN') ?? '*';
    const methods = this.configService.get<string>('CORS_METHODS') ?? 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS';

    this.allowedOrigins = origins === '*' ? ['*'] : origins.split(',').map((o) => o.trim());
    this.allowedMethods = methods.split(',').map((m) => m.trim());
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const origin = req.headers.origin;

    // Set CORS headers
    if (this.allowedOrigins.includes('*')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (origin && this.allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }

    res.setHeader(
      'Access-Control-Allow-Methods',
      this.allowedMethods.join(', '),
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, X-Correlation-Id, Accept, Origin',
    );
    res.setHeader(
      'Access-Control-Expose-Headers',
      'X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset',
    );
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  }
}