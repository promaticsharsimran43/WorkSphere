
import {
  Injectable,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';

import { SignupDto } from './dto/signup.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {  verify,hash, argon2id } from 'argon2';
import { Prisma } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';
import { ConfigService } from '@nestjs/config';



@Injectable()
export class AuthService {
constructor(
  private readonly prisma: PrismaService,
  private readonly jwtService: JwtService,
  private readonly configService: ConfigService,
) {}

async signup(signupDto: SignupDto) {
  const {
    username,
    email,
    designation,
    department,
    password,
    confirmPassword,
  } = signupDto;

  // 1. Check whether passwords match
  if (password !== confirmPassword) {
    throw new BadRequestException(
      'Password and confirm password do not match',
    );
  }

  // 2. Check whether username or email already exists
  const existingUser = await this.prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    if (existingUser.email === email) {
      throw new ConflictException('Email already registered');
    }

    throw new ConflictException('Username already taken');
  }

  // 3. Hash password
  const hashedPassword = await hash(password, {
    type: argon2id,
  });

  try {
    // 4. Create user
    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        designation,
        department,
        password: hashedPassword,
      },
      select: {
        id: true,
        username: true,
        email: true,
        designation: true,
        department: true,
        role: true,
        createdAt: true,
      },
    });

    return {
      message: 'Registration successful',
      user,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Email or username already exists',
      );
    }

    throw error;
  }
}

 
async login(loginDto: LoginDto) {
  const { email, password } = loginDto;

  // 1. Find user by email
  const user = await this.prisma.user.findUnique({
    where: { email },
  });

  // 2. Check whether user exists
  if (!user) {
    throw new UnauthorizedException('Invalid email or password');
  }

  // 3. Verify password using Argon2
 let isPasswordValid = false;

try {
  isPasswordValid = await verify(user.password, password);
} catch {
  throw new UnauthorizedException('Invalid email or password');
}

if (!isPasswordValid) {
  throw new UnauthorizedException('Invalid email or password');
}
  if (!isPasswordValid) {
    throw new UnauthorizedException('Invalid email or password');
  }

  // 4. Generate JWT payload
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  // 5. Generate access token
  const accessToken = await this.jwtService.signAsync(payload);

  // 6. Generate refresh token
  const refreshToken = await this.jwtService.signAsync(payload, {
    secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    expiresIn: '7d',
  });

  // 7. Hash refresh token
  const hashedRefreshToken = await hash(refreshToken, {
    type: argon2id,
  });

  // 8. Store hashed refresh token in PostgreSQL
  await this.prisma.refreshToken.create({
    data: {
      tokenHash: hashedRefreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // 9. Return tokens and safe user details
  return {
    message: 'Login successful',
    access_token: accessToken,
    refresh_token: refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      designation: user.designation,
      department: user.department,
      role: user.role,
    },
  };
}


async refresh(refreshToken: string) {
  // 1. Verify refresh token signature and expiry
  let payload: {
    sub: number;
    email: string;
    role: string;
  };

  try {
    payload = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      ),
    });
  } catch {
    throw new UnauthorizedException('Invalid or expired refresh token');
  }

  // 2. Find active refresh tokens belonging to this user
  const storedTokens = await this.prisma.refreshToken.findMany({
    where: {
      userId: payload.sub,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
  });

  // 3. Compare the received token with stored Argon2 hashes
  let matchedToken: (typeof storedTokens)[number] | undefined;

  for (const storedToken of storedTokens) {
    if (await verify(storedToken.tokenHash, refreshToken)) {
      matchedToken = storedToken;
      break;
    }
  }

  if (!matchedToken) {
    throw new UnauthorizedException('Refresh token not found or revoked');
  }

  // 4. Generate new tokens
  const newPayload = {
    sub: payload.sub,
    email: payload.email,
    role: payload.role,
  };

  const newAccessToken = await this.jwtService.signAsync(newPayload);

  const newRefreshToken = await this.jwtService.signAsync(newPayload, {
    secret: this.configService.getOrThrow<string>(
      'JWT_REFRESH_SECRET',
    ),
    expiresIn: '7d',
  });

  // 5. Hash the new refresh token
  const newTokenHash = await hash(newRefreshToken, {
    type: argon2id,
  });

  // 6. Revoke old token and store new token atomically
  await this.prisma.$transaction(async (tx) => {
    const revoked = await tx.refreshToken.updateMany({
      where: {
        id: matchedToken.id,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        revokedAt: new Date(),
      },
    });

    if (revoked.count !== 1) {
      throw new UnauthorizedException('Refresh token already used');
    }

    await tx.refreshToken.create({
      data: {
        tokenHash: newTokenHash,
        userId: payload.sub,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
  });

  // 7. Return new tokens
  return {
    message: 'Token refreshed successfully',
    access_token: newAccessToken,
    refresh_token: newRefreshToken,
  };
}

}
