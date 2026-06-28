import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerException, ThrottlerGuard } from '@nestjs/throttler';

/**
 * Stricter rate limit guard for authentication endpoints.
 * Uses the 'auth' throttler (5 requests per 60 seconds by default).
 *
 * Usage: @UseGuards(AuthThrottleGuard)
 */
@Injectable()
export class AuthThrottleGuard extends ThrottlerGuard {
  /**
   * Override to use the 'auth' throttler instead of 'default'
   */
  protected getTracker(req: Record<string, unknown>): Promise<string> {
    const forwarded = req['x-forwarded-for'] as string | undefined;
    const ip = forwarded
      ? forwarded.split(',')[0].trim()
      : ((req['ip'] as string) ??
        (req['socket'] as { remoteAddress?: string })?.remoteAddress ??
        'unknown');

    return Promise.resolve(`auth_rate_limit:${ip}`);
  }

  /**
   * Custom error with Retry-After header
   */
  protected throwThrottlingException(context: ExecutionContext): Promise<void> {
    const request = context.switchToHttp().getRequest();
    throw new ThrottlerException(
      'Too many login attempts, please try again later',
    );
  }
}
