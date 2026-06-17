import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { IUserResponse } from '../user/interfaces/user.interface';
import { UserService } from '../user/user.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginResponse {
  user: IUserResponse;
  tokens: AuthTokens;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<LoginResponse> {
    const user = await this.userService.create({
      username: registerDto.username,
      email: registerDto.email,
      password: registerDto.password,
      displayName: registerDto.displayName,
    });

    const tokens = this.generateTokens(user);

    this.logger.log(`New user registered: ${user.username}`);
    return { user, tokens };
  }

  async login(loginDto: LoginDto): Promise<LoginResponse> {
    const user = await this.validateUser(loginDto.username, loginDto.password);

    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const tokens = this.generateTokens(user);

    await this.userService.updateOnlineStatus(user.id, true);

    this.logger.log(`User logged in: ${user.username}`);
    return { user, tokens };
  }

  async validateUser(
    username: string,
    password: string,
  ): Promise<IUserResponse | null> {
    let userDoc = await this.userService.findByUsername(username);

    if (!userDoc) {
      userDoc = await this.userService.findByEmail(username);
    }

    if (!userDoc) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, userDoc.password);

    if (!isPasswordValid) {
      return null;
    }

    // Ensure we have a valid ID before calling findById
    const userId = String(userDoc._id);
    if (!userId || userId === 'undefined') {
      this.logger.error('User document has no valid _id');
      return null;
    }

    return this.userService.findById(userId);
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const refreshSecret =
        this.configService.get<string>('JWT_REFRESH_SECRET') ??
        'refresh-secret';

      const payload = this.jwtService.verify(refreshToken, {
        secret: refreshSecret,
      });

      const user = await this.userService.findById(payload.sub);

      if (!user) {
        throw new UnauthorizedException('User no longer exists');
      }

      return this.generateTokens(user);
    } catch (error) {
      this.logger.warn(
        `Token refresh failed: ${error instanceof Error ? error.message : 'Invalid token'}`,
      );
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    await this.userService.updateOnlineStatus(userId, false);
    this.logger.log(`User logged out: ${userId}`);
  }

  generateTokens(user: IUserResponse): AuthTokens {
    // Safety check
    if (!user.id || user.id === 'undefined') {
      this.logger.error(
        'Cannot generate tokens: user.id is undefined or invalid',
      );
      this.logger.error('User object:', JSON.stringify(user, null, 2));
      throw new Error('Invalid user: missing ID');
    }

    const payload = {
      sub: user.id,
      username: user.username,
      roles: user.roles,
    };

    this.logger.debug(
      `Generating tokens for user: ${user.username} (${user.id})`,
    );

    const accessSecret =
      this.configService.get<string>('JWT_SECRET') ?? 'default-secret';
    const accessExpiration =
      this.configService.get<string>('JWT_EXPIRATION') ?? '15m';
    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ?? 'refresh-secret';
    const refreshExpiration =
      this.configService.get<string>('JWT_REFRESH_EXPIRATION') ?? '7d';

    const accessToken = this.jwtService.sign(payload, {
      secret: accessSecret,
      expiresIn: accessExpiration,
    } as any);

    const refreshToken = this.jwtService.sign(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpiration,
    } as any);

    const expiresIn = this.parseExpirationToSeconds(accessExpiration);

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  private parseExpirationToSeconds(expiration: string): number {
    const match = expiration.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 900;
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        return 900;
    }
  }
}
