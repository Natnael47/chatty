import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  private readonly logger = new Logger(LocalStrategy.name);

  constructor(private readonly authService: AuthService) {
    super({
      usernameField: 'username',
      passwordField: 'password',
    });
  }

  async validate(
    username: string,
    password: string,
  ): Promise<{ sub: string; username: string; roles: string[] }> {
    const user = await this.authService.validateUser(username, password);

    if (!user) {
      this.logger.warn(
        `Local authentication failed for username: ${username}`,
      );
      throw new UnauthorizedException('Invalid username or password');
    }

    return {
      sub: user.id,
      username: user.username,
      roles: user.roles,
    };
  }
}