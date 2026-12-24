
import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: {
    sub: number;
    email: string;
    role: string;
  }) {
    // 1. Find the user in the database.
    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isBlocked: true,
      },
    });

    // 2. Reject deleted or nonexistent users.
    if (!user) {
      throw new UnauthorizedException(
        'User account not found',
      );
    }

    // 3. Reject blocked accounts.
    if (user.isBlocked) {
      throw new ForbiddenException(
        'Your account has been blocked. Please contact the administrator.',
      );
    }

    // 4. Return current database information.
    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
