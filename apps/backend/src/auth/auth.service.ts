
import {
  Injectable,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { MailService } from '../mail/mail.service.js';

import { SignupDto } from './dto/signup.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {  verify,hash, argon2id } from 'argon2';
import { Prisma, User } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';
import { ConfigService } from '@nestjs/config';


import {
  randomUUID,
  randomBytes,
  createHash,
} from 'crypto';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { TwilioService } from '../twilio/twilio.service.js';



@Injectable()
export class AuthService {
constructor(
  private readonly prisma: PrismaService,
  private readonly jwtService: JwtService,
  private readonly configService: ConfigService,
  private readonly mailService: MailService,
    private readonly twilioService: TwilioService,
) {}


private async sendVerificationToken(
  userId: number,
  email: string,
): Promise<boolean> {
  // 1. Generate a secure random token
  const verificationToken = randomBytes(32).toString('hex');

  // 2. Hash the token before storing it
  const tokenHash = createHash('sha256')
    .update(verificationToken)
    .digest('hex');

  // 3. Set token expiry to 24 hours
  const expiresAt = new Date(
    Date.now() + 24 * 60 * 60 * 1000,
  );

  // 4. Invalidate previous unused verification tokens
  // and save the new token atomically
  await this.prisma.$transaction(async (tx) => {
    await tx.emailVerificationToken.updateMany({
      where: {
        userId,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });

    await tx.emailVerificationToken.create({
      data: {
        tokenHash,
        userId,
        expiresAt,
      },
    });
  });

  // 5. Generate frontend verification link
  const frontendUrl = this.configService.getOrThrow<string>(
    'FRONTEND_URL',
  );

  const verificationUrl =
    `${frontendUrl}/employee/verify-email?token=${encodeURIComponent(verificationToken)}`;

  // 6. Send verification email
  try {
    await this.mailService.sendVerificationEmail(
      email,
      verificationUrl,
    );

    return true;
  } catch {
    // Account and token remain saved.
    // User can request another email later.
    return false;
  }
}


async verifyEmail(token: string) {
  // 1. Check whether token was provided
  if (!token || !token.trim()) {
    throw new BadRequestException(
      'Verification token is required',
    );
  }

  // 2. Hash the received token
  const tokenHash = createHash('sha256')
    .update(token)
    .digest('hex');

  // 3. Find the token in the database
  const verificationToken =
    await this.prisma.emailVerificationToken.findUnique({
      where: {
        tokenHash,
      },
    });

  // 4. Check whether token exists, is unused and is not expired
  if (
    !verificationToken ||
    verificationToken.usedAt ||
    verificationToken.expiresAt <= new Date()
  ) {
    throw new BadRequestException(
      'Invalid or expired verification token',
    );
  }

  // 5. Verify email and consume token atomically
  await this.prisma.$transaction(async (tx) => {
    const updatedToken =
      await tx.emailVerificationToken.updateMany({
        where: {
          id: verificationToken.id,
          usedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },
        data: {
          usedAt: new Date(),
        },
      });

    // Prevent simultaneous reuse of the same token
    if (updatedToken.count !== 1) {
      throw new BadRequestException(
        'Invalid or expired verification token',
      );
    }

    // 6. Mark the user's email as verified
    await tx.user.update({
      where: {
        id: verificationToken.userId,
      },
      data: {
        emailVerified: true,
      },
    });

    // 7. Invalidate other unused verification tokens
    await tx.emailVerificationToken.updateMany({
      where: {
        userId: verificationToken.userId,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });
  });

  return {
    message: 'Email verified successfully',
  };
}


async resendVerification(email: string) {
  // 1. Validate email
  if (!email || !email.trim()) {
    throw new BadRequestException('Email is required');
  }

  // 2. Find user
  const user = await this.prisma.user.findUnique({
    where: { email: email.trim() },
  });

  // 3. Check whether user exists
  if (!user) {
    throw new BadRequestException('Unable to resend verification email');
  }

  // 4. Check whether email is already verified
  if (user.emailVerified) {
    throw new BadRequestException('Email is already verified');
  }

  // 5. Find latest verification token
  const latestToken =
    await this.prisma.emailVerificationToken.findFirst({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

  // 6. Check 60-second cooldown
  if (latestToken) {
    const cooldown = 60 * 1000;

    const timeSinceLastEmail =
      Date.now() - latestToken.createdAt.getTime();

    if (timeSinceLastEmail < cooldown) {
      const remainingSeconds = Math.ceil(
        (cooldown - timeSinceLastEmail) / 1000,
      );

      throw new BadRequestException(
        `Please wait ${remainingSeconds} seconds before requesting another verification email`,
      );
    }
  }

  // 7. Generate new token and send email
  const emailSent = await this.sendVerificationToken(
    user.id,
    user.email,
  );

  // 8. Check email delivery
  if (!emailSent) {
    throw new BadRequestException(
      'Verification email could not be sent. Please try again later.',
    );
  }

  return {
    message: 'Verification email sent successfully',
  };
}


// Send phone OTP using Twilio Verify
private async sendPhoneOtp(
  phone: string,
): Promise<boolean> {
  try {
    await this.twilioService.sendVerificationCode(phone);
    return true;
  } catch (error) {
    console.error('Phone OTP sending failed:', error);
    return false;
  }
}

// Resend phone OTP
async resendPhoneOtp(phone: string) {
  if (!phone || !phone.trim()) {
    throw new BadRequestException(
      'Phone number is required',
    );
  }

  const user = await this.prisma.user.findUnique({
    where: { phone },
  });

  if (!user) {
    throw new BadRequestException(
      'Unable to send verification code',
    );
  }

  if (user.isPhoneVerified) {
    throw new BadRequestException(
      'Phone number is already verified',
    );
  }

  const sent = await this.sendPhoneOtp(phone);

  if (!sent) {
    throw new BadRequestException(
      'Unable to send OTP. Please try again later.',
    );
  }

  return {
    message: 'Verification OTP sent successfully',
  };
}

// Verify phone OTP
async verifyPhoneOtp(phone: string, otp: string) {
  if (!phone || !phone.trim()) {
    throw new BadRequestException(
      'Phone number is required',
    );
  }

  if (!otp || !otp.trim()) {
    throw new BadRequestException(
      'Verification code is required',
    );
  }

  const user = await this.prisma.user.findUnique({
    where: { phone },
  });

  if (!user) {
    throw new BadRequestException(
      'Invalid phone number or verification code',
    );
  }

  if (user.isPhoneVerified) {
    throw new BadRequestException(
      'Phone number is already verified',
    );
  }

  // Ask Twilio Verify to validate the submitted OTP
  const isValid = await this.twilioService.verifyCode(
    phone,
    otp,
  );

  if (!isValid) {
    throw new BadRequestException(
      'Incorrect or expired verification code',
    );
  }

  // Update phone verification status
  const updated = await this.prisma.user.updateMany({
    where: {
      id: user.id,
      isPhoneVerified: false,
    },
    data: {
      isPhoneVerified: true,
    },
  });

  if (updated.count !== 1) {
    throw new BadRequestException(
      'Phone number is already verified',
    );
  }

  return {
    message: 'Phone number verified successfully',
  };
}



//enerates a six-digit OTP, saves its hash in PostgreSQL and sends the actual OTP through Twilio.





async signup(signupDto: SignupDto) {
  const {
    username,
    email,
    designation,
    department,
    password,
    confirmPassword,
    phone,
  } = signupDto;

  // 1. Check whether passwords match
  if (password !== confirmPassword) {
    throw new BadRequestException(
      'Password and confirm password do not match',
    );
  }

  // 2. Check username, email and phone together
  const existingUser = await this.prisma.user.findFirst({
    where: {
      OR: [
        { username },
        { email },
        ...(phone ? [{ phone }] : []),
      ],
    },
  });

  if (existingUser) {
    if (existingUser.email === email) {
      throw new ConflictException(
        'Email already registered',
      );
    }

    if (existingUser.username === username) {
      throw new ConflictException(
        'Username already taken',
      );
    }

    throw new ConflictException(
      'Phone number already registered',
    );
  }

  // 3. Hash password using Argon2id
  const hashedPassword = await hash(password, {
    type: argon2id,
  });

  try {
    // 4. Create user in PostgreSQL
    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        designation,
        department,
        password: hashedPassword,
        phone,
      },
      select: {
        id: true,
        username: true,
        email: true,
        designation: true,
        department: true,
        role: true,
        emailVerified: true,
        phone: true,
        isPhoneVerified: true,
        createdAt: true,
      },
    });

    // 5. Send email verification
    const emailSent = await this.sendVerificationToken(
      user.id,
      user.email,
    );

    // 6. Send phone OTP
 // 6. Send phone OTP using Twilio Verify
const phoneOtpSent = user.phone
  ? await this.sendPhoneOtp(user.phone)
  : false;

    // 7. Return signup response
    return {
      message:
        emailSent && phoneOtpSent
          ? 'Registration successful. Please verify your email and phone number.'
          : emailSent
            ? 'Registration successful. Verification email sent, but phone OTP could not be sent.'
            : phoneOtpSent
              ? 'Registration successful. Phone OTP sent, but verification email could not be sent.'
              : 'Registration successful, but verification messages could not be sent. Please request them again.',

      verificationEmailSent: emailSent,
      phoneOtpSent,
      user,
    };

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Email, username or phone number already exists',
      );
    }

    throw error;
  }
}

// Generate WorkSphere access token and refresh token
private async generateAuthTokens(user: User): Promise<{
  accessToken: string;
  refreshToken: string;
}> {
  // 1. Generate unique session ID and refresh token ID
  const sessionId = randomUUID();
  const jti = randomUUID();

  // 2. Prepare access token payload
  const accessPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  // 3. Prepare refresh token payload
  const refreshPayload = {
    ...accessPayload,
    sid: sessionId,
    jti,
  };

  // 4. Generate access token
  const accessToken = await this.jwtService.signAsync(
    accessPayload,
  );

  // 5. Generate refresh token
  const refreshToken = await this.jwtService.signAsync(
    refreshPayload,
    {
      secret: this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      ),
      expiresIn: '7d',
    },
  );

  // 6. Hash refresh token before saving
  const hashedRefreshToken = await hash(refreshToken, {
    type: argon2id,
  });

  // 7. Calculate expiry date
  const expiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000,
  );

  // 8. Save session and refresh token together
  await this.prisma.$transaction(async (tx) => {
    await tx.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        expiresAt,
      },
    });

    await tx.refreshToken.create({
      data: {
        jti,
        sessionId,
        tokenHash: hashedRefreshToken,
        userId: user.id,
        expiresAt,
      },
    });
  });

  // 9. Return generated tokens
  return {
    accessToken,
    refreshToken,
  };
}


// Generate a secure one-time OAuth login code
private async generateOAuthLoginCode(user: User) {
  // 1. Generate a cryptographically secure random code
  const code = randomBytes(32).toString('hex');

  // 2. Hash the code before storing it
  const codeHash = createHash('sha256')
    .update(code)
    .digest('hex');

  // 3. Set code expiry to 60 seconds
  const expiresAt = new Date(Date.now() + 60 * 1000);

  // 4. Store only the hashed code in database
  await this.prisma.oAuthLoginCode.create({
    data: {
      codeHash,
      userId: user.id,
      expiresAt,
    },
  });

  // 5. Return original code to frontend
  return {
    message: 'Google authentication successful',
    code,
    expiresIn: 60,
  };
}
 async googleLogin(googleUser: {
  googleId: string;
  email: string;
  emailVerified: boolean;
  firstName?: string | null;
  lastName?: string | null;
  picture?: string | null;
}) {
  const { googleId, email, emailVerified } = googleUser;

  // 1. Only accept Google accounts with verified email addresses.
  if (!email || !emailVerified) {
    throw new UnauthorizedException(
      'Google account email is not verified.',
    );
  }

  // 2. First, find an account already linked to this Google ID.
  let user = await this.prisma.user.findUnique({
    where: { googleId },
  });

  // 3. If no Google-linked account exists, check by email.
  if (!user) {
    user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (user) {
      // Do not link an account already connected to another Google ID.
      if (user.googleId && user.googleId !== googleId) {
        throw new ConflictException(
          'This account is already linked to another Google account.',
        );
      }

      // Blocked accounts must not be linked or authenticated.
      if (user.isBlocked) {
        throw new ForbiddenException(
          'Your account has been blocked. Please contact the administrator.',
        );
      }

      // Link the verified Google account to the existing user.
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          googleId,
          emailVerified: true,
        },
      });
    } else {
      // 4. Create a new user if this email does not exist.
      const usernamePrefix =
        email
          .split('@')[0]
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 20) || 'user';

      const username =
        `${usernamePrefix}-${randomUUID().slice(0, 8)}`;

      user = await this.prisma.user.create({
        data: {
          username,
          email,
          googleId,
          password: null,
          emailVerified: true,
        },
      });
    }
  }

  // 5. Final blocked-account check before creating tokens.
  if (user.isBlocked) {
    throw new ForbiddenException(
      'Your account has been blocked. Please contact the administrator.',
    );
  }

// Generate one-time OAuth login code
return this.generateOAuthLoginCode(user);
}

// Exchange one-time OAuth code for WorkSphere JWT tokens
async exchangeOAuthLoginCode(code: string) {

  if (!code) {
    throw new UnauthorizedException(
      'OAuth login code is required.',
    );
  }

  // 1. Hash the received code
  const codeHash = createHash('sha256')
    .update(code)
    .digest('hex');

  // 2. Find the stored code and associated user
  const storedCode =
    await this.prisma.oAuthLoginCode.findUnique({
      where: { codeHash },
      include: { user: true },
    });

  // 3. Validate code
  const now = new Date();

  if (
    !storedCode ||
    storedCode.usedAt ||
    storedCode.expiresAt <= now
  ) {
    throw new UnauthorizedException(
      'Invalid or expired OAuth login code.',
    );
  }

  // 4. Check whether account is blocked
  if (storedCode.user.isBlocked) {
    throw new ForbiddenException(
      'Your account has been blocked. Please contact the administrator.',
    );
  }

  // 5. Atomically mark code as used
  const consumed =
    await this.prisma.oAuthLoginCode.updateMany({
      where: {
        id: storedCode.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        usedAt: now,
      },
    });

  // Prevent code reuse and concurrent exchanges
  if (consumed.count !== 1) {
    throw new UnauthorizedException(
      'Invalid or expired OAuth login code.',
    );
  }

  // 6. Generate existing WorkSphere authentication tokens
  const { accessToken, refreshToken } =
    await this.generateAuthTokens(storedCode.user);

  // 7. Return authentication details
  return {
    message: 'Google login successful',
    access_token: accessToken,
    refresh_token: refreshToken,
    user: {
      id: storedCode.user.id,
      username: storedCode.user.username,
      email: storedCode.user.email,
      designation: storedCode.user.designation,
      department: storedCode.user.department,
      role: storedCode.user.role,
    },
  };
}


async login(loginDto: LoginDto) {
  const { email, password } = loginDto;

  const MAX_FAILED_ATTEMPTS = 5;
  const LOCK_DURATION = 15 * 60 * 1000;

  // 1. Find user by email
  const user = await this.prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new UnauthorizedException(
      'Invalid email or password',
    );
  }

  // 2. Check whether account is blocked
    // 2. Check whether account is blocked
  if (user.isBlocked) {
    throw new ForbiddenException(
      'Your account has been blocked. Please contact the administrator.',
    );
  }

  // 3. Check whether account is currently locked

  // 2. Check whether account is currently locked
  const now = new Date();

  if (user.lockedUntil && user.lockedUntil > now) {
   throw new HttpException(
  'Too many failed login attempts. Please try again later.',
  HttpStatus.TOO_MANY_REQUESTS,
);
  }

  // 3. Reset an expired account lock
  if (user.lockedUntil && user.lockedUntil <= now) {
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  }

  // 4. Verify password using Argon2

// 4. Verify password using Argon2
// Google-only accounts have no local password.
let isPasswordValid = false;

if (user.password) {
  try {
    isPasswordValid = await verify(
      user.password,
      password,
    );
  } catch {
    throw new UnauthorizedException(
      'Invalid email or password',
    );
  }
}


  // 5. Handle incorrect password
  if (!isPasswordValid) {
    const updatedUser = await this.prisma.$transaction(
      async (tx) => {
        const updated = await tx.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: {
              increment: 1,
            },
          },
          select: {
            failedLoginAttempts: true,
          },
        });

        // 6. Lock account after five failed attempts
        if (
          updated.failedLoginAttempts >=
          MAX_FAILED_ATTEMPTS
        ) {
          await tx.user.update({
            where: { id: user.id },
            data: {
              lockedUntil: new Date(
                Date.now() + LOCK_DURATION,
              ),
            },
          });
        }

        return updated;
      },
    );

    if (
      updatedUser.failedLoginAttempts >=
      MAX_FAILED_ATTEMPTS
    ) {
      throw new HttpException(
  'Too many failed login attempts. Your account is temporarily locked for 15 minutes.',
  HttpStatus.TOO_MANY_REQUESTS,
);
    }

    throw new UnauthorizedException(
      'Invalid email or password',
    );
  }

  // 7. Check employee email verification
  // Admin login remains unaffected.

// 7. Check USER email verification
// ADMIN login remains unaffected.
if (
  user.role === 'USER' &&
  !user.emailVerified
) {
  throw new ForbiddenException({
    statusCode: 403,
    code: 'EMAIL_NOT_VERIFIED',
    message: 'Please verify your email before logging in.',
  });
}


  // 8. Reset failed attempts after successful authentication
  await this.prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });

  // 9. Generate unique session ID and refresh token ID
  // Generate WorkSphere authentication tokens
const { accessToken, refreshToken } =
  await this.generateAuthTokens(user);

// Return authentication details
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
  // 1. Define refresh token payload
  type RefreshPayload = {
    sub: number;
    email: string;
    role: string;
    sid: string;
    jti: string;
  };

  // 2. Verify refresh token signature and expiry
  let payload: RefreshPayload;

  try {
    payload = await this.jwtService.verifyAsync<RefreshPayload>(
      refreshToken,
      {
        secret: this.configService.getOrThrow<string>(
          'JWT_REFRESH_SECRET',
        ),
      },
    );
  } catch {
    throw new UnauthorizedException(
      'Invalid or expired refresh token',
    );
  }

  // 3. Validate required token claims
  if (
    !payload.sub ||
    !payload.sid ||
    !payload.jti ||
    !payload.email ||
    !payload.role
  ) {
    throw new UnauthorizedException('Invalid refresh token payload');
  }

  // 4. Find refresh token using its unique jti
  const storedToken = await this.prisma.refreshToken.findUnique({
    where: {
      jti: payload.jti,
    },
    include: {
      session: true,
    },
  });

  if (!storedToken) {
    throw new UnauthorizedException(
      'Refresh token not found or revoked',
    );
  }

  // 5. Validate token ownership and session association
  if (
    storedToken.userId !== payload.sub ||
    storedToken.sessionId !== payload.sid ||
    !storedToken.session
  ) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  // 6. Check whether refresh token is active
  const now = new Date();

  if (
    storedToken.revokedAt ||
    storedToken.expiresAt <= now
  ) {
    throw new UnauthorizedException(
      'Refresh token expired or revoked',
    );
  }

  // 7. Check whether session is active
  if (
    storedToken.session.revokedAt ||
    storedToken.session.expiresAt <= now
  ) {
    throw new UnauthorizedException(
      'Session expired or revoked',
    );
  }

  // 8. Verify received token against its Argon2 hash
  let isTokenValid = false;

  try {
    isTokenValid = await verify(
      storedToken.tokenHash,
      refreshToken,
    );
  } catch {
    throw new UnauthorizedException('Invalid refresh token');
  }

  if (!isTokenValid) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  // 9. Generate a new jti, keeping the same session ID
  const newJti = randomUUID();

  const newPayload = {
    sub: payload.sub,
    email: payload.email,
    role: payload.role,
    sid: payload.sid,
    jti: newJti,
  };

  // 10. Generate new access token
  const newAccessToken = await this.jwtService.signAsync({
    sub: payload.sub,
    email: payload.email,
    role: payload.role,
  });

  // 11. Generate new refresh token
  const newRefreshToken = await this.jwtService.signAsync(
    newPayload,
    {
      secret: this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      ),
      expiresIn: '7d',
    },
  );

  // 12. Hash new refresh token
  const newTokenHash = await hash(newRefreshToken, {
    type: argon2id,
  });

  // 13. Calculate new token expiry
  // Never allow a refresh token to outlive its session.
  const tokenExpiry = new Date(
    Math.min(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
      storedToken.session.expiresAt.getTime(),
    ),
  );

  // 14. Revoke old token and save new token atomically
  await this.prisma.$transaction(async (tx) => {
    // Recheck session inside the transaction
    const activeSession = await tx.session.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!activeSession) {
      throw new UnauthorizedException(
        'Session expired or revoked',
      );
    }

    // Revoke old refresh token
    const revoked = await tx.refreshToken.updateMany({
      where: {
        id: storedToken.id,
        jti: payload.jti,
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
      throw new UnauthorizedException(
        'Refresh token already used',
      );
    }

    // Store replacement refresh token
    await tx.refreshToken.create({
      data: {
        jti: newJti,
        sessionId: payload.sid,
        tokenHash: newTokenHash,
        userId: payload.sub,
        expiresAt: tokenExpiry,
      },
    });
  });

  // 15. Return new tokens
  return {
    message: 'Token refreshed successfully',
    access_token: newAccessToken,
    refresh_token: newRefreshToken,
  };
}


async logout(refreshToken: string) {
  // 1. Verify refresh token
  type RefreshPayload = {
    sub: number;
    email: string;
    role: string;
    sid: string;
    jti: string;
  };

  let payload: RefreshPayload;

  try {
    payload = await this.jwtService.verifyAsync<RefreshPayload>(
      refreshToken,
      {
        secret: this.configService.getOrThrow<string>(
          'JWT_REFRESH_SECRET',
        ),
      },
    );
  } catch {
    throw new UnauthorizedException(
      'Invalid or expired refresh token',
    );
  }

  // 2. Find the refresh token and its session
  const storedToken = await this.prisma.refreshToken.findUnique({
    where: {
      jti: payload.jti,
    },
    include: {
      session: true,
    },
  });

  if (!storedToken || !storedToken.session) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  // 3. Verify ownership and session association
  if (
    storedToken.userId !== payload.sub ||
    storedToken.sessionId !== payload.sid
  ) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  // 4. Check whether the token and session are active
  const now = new Date();

  if (
    storedToken.revokedAt ||
    storedToken.expiresAt <= now ||
    storedToken.session.revokedAt ||
    storedToken.session.expiresAt <= now
  ) {
    throw new UnauthorizedException(
      'Session already expired or revoked',
    );
  }

  // 5. Verify refresh token hash
  const isValid = await verify(
    storedToken.tokenHash,
    refreshToken,
  );

  if (!isValid) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  // 6. Revoke session and all its refresh tokens
  await this.prisma.$transaction(async (tx) => {
    const revokedSession = await tx.session.updateMany({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        revokedAt: new Date(),
      },
    });

    if (revokedSession.count !== 1) {
      throw new UnauthorizedException(
        'Session already expired or revoked',
      );
    }

    await tx.refreshToken.updateMany({
      where: {
        sessionId: payload.sid,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  });

  return {
    message: 'Logout successful',
  };
}

async forgotPassword(email: string) {

  // 1. Find user using email
  const user = await this.prisma.user.findUnique({
    where: { email },
  });

  // 2. Return a generic response if user does not exist
  if (!user) {
    return {
      message: 'If the email exists, a password reset link has been sent.',
    };
  }

  // 3. Generate a secure random token
  const resetToken = randomBytes(32).toString('hex');

  // 4. Hash token before storing it
  const tokenHash = createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // 5. Set expiry to 15 minutes
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  // 6. Invalidate previous unused reset tokens
  await this.prisma.passwordResetToken.updateMany({
    where: {
      userId: user.id,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });

  // 7. Save new reset token hash
  await this.prisma.passwordResetToken.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
  });

  // 8. Create reset link
  const frontendUrl = this.configService.getOrThrow<string>(
    'FRONTEND_URL',
  );

  const resetLink = `${frontendUrl}/employee/reset-password?token=${resetToken}`;

  // 9. Send reset email
  await this.mailService.sendPasswordResetEmail(
    user.email,
    resetLink,
  );

  return {
    message: 'If the email exists, a password reset link has been sent.',
  };
}


async resetPassword(dto: ResetPasswordDto) {
  // 1. Check whether passwords match
  if (dto.password !== dto.confirmPassword) {
    throw new BadRequestException('Passwords do not match');
  }

  // 2. Hash the reset token using SHA-256
  const tokenHash = createHash('sha256')
    .update(dto.token)
    .digest('hex');

  // 3. Find the reset token in database
  const resetToken = await this.prisma.passwordResetToken.findUnique({
    where: {
      tokenHash,
    },
  });

  // 4. Validate token
  if (
    !resetToken ||
    resetToken.usedAt ||
    resetToken.expiresAt <= new Date()
  ) {
    throw new BadRequestException(
      'Invalid or expired password reset token',
    );
  }

  // 5. Hash new password using Argon2id
  const hashedPassword = await hash(dto.password, {
    type: argon2id,
  });

  // 6. Update password and consume token atomically
  await this.prisma.$transaction(async (tx) => {
    // Prevent token reuse, including simultaneous requests
    const updatedToken = await tx.passwordResetToken.updateMany({
      where: {
        id: resetToken.id,
        usedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        usedAt: new Date(),
      },
    });

    if (updatedToken.count !== 1) {
      throw new BadRequestException(
        'Invalid or expired password reset token',
      );
    }

    // Update user's password
    await tx.user.update({
      where: {
        id: resetToken.userId,
      },
      data: {
        password: hashedPassword,
      },
    });

    // Revoke existing sessions
    await tx.session.updateMany({
      where: {
        userId: resetToken.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    // Revoke existing refresh tokens
    await tx.refreshToken.updateMany({
      where: {
        userId: resetToken.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  });

  return {
    message: 'Password reset successful',
  };
}


}
