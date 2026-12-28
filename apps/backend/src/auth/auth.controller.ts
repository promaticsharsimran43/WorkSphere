
import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignupDto } from './dto/signup.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { Request, Response } from 'express';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { MailService } from '../mail/mail.service.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { Throttle } from '@nestjs/throttler';
import { ResendPhoneOtpDto } from './dto/send-otp.dto.js';
import { VerifyPhoneOtpDto } from './dto/verify-otp.dto.js';
import { GoogleAuthGuard } from './google-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService,
    private readonly mailService: MailService,
  ) {}

  @Post('signup')
  async signup(@Body() body: SignupDto) {
    return this.authService.signup(body);
  }

 @Post('login')
 @Throttle({
  default: {
    limit: 5,
    ttl: 60000,
  },
})
async login(@Body() body: LoginDto) {
  console.log('Login email received:', body?.email);
  console.log('Login body keys:', Object.keys(body ?? {}));

  return this.authService.login(body);
}

// @Post('login')
// async login(@Body() body: LoginDto) {
//   return this.authService.login(body);
// }


// Start Google OAuth login
@Get('google')
@UseGuards(GoogleAuthGuard)
googleLogin() {
  // Passport redirects the user to Google.
}

// Google OAuth callback
// Google OAuth callback
@Get('google/callback')
@UseGuards(GoogleAuthGuard)
async googleLoginCallback(
  @Req()
  req: Request & {
    user: {
      googleId: string;
      email: string;
      emailVerified: boolean;
      firstName?: string | null;
      lastName?: string | null;
      picture?: string | null;
    };
  },
  @Res() res: Response,
) {
  // Generate the temporary one-time OAuth code
  const result = await this.authService.googleLogin(req.user);

  // Redirect the browser to the frontend callback page
  const frontendUrl =
    process.env.FRONTEND_URL || 'http://localhost:3000';

 const callbackUrl =
  `${frontendUrl}/employee/auth/google/callback?code=${encodeURIComponent(result.code)}`;

return res.redirect(callbackUrl);
}


@Post('refresh')
refresh(@Body() body: RefreshTokenDto) {
  return this.authService.refresh(body.refresh_token);
}

@UseGuards(JwtAuthGuard)
@Get('profile')
getProfile(@Req() req: any) {
  return req.user;
}



  @Post('logout')
    async logout(@Body() body: RefreshTokenDto) {
      return this.authService.logout(body.refresh_token);
      }

@Post('forgot-password')
@HttpCode(HttpStatus.OK)
async forgotPassword(@Body() dto: ForgotPasswordDto) {
  return this.authService.forgotPassword(dto.email);
}

//test mail
// @Post('test-email')
// async testEmail(@Body('email') email: string) {
//   await this.mailService.sendPasswordResetEmail(
//     email,
//     'http://localhost:3000/employee/reset-password?token=test-token',
//   );

//   return {
//     message: 'Test email sent successfully',
//   };
// }

// Change the reset link to your frontend URL
// In auth.service.ts, find where you create the reset link. It should look similar to:
// const resetLink =
//   `${this.configService.get('FRONTEND_URL')}/employee/reset-password?token=${resetToken}`;

@Post('reset-password')
async resetPassword(
  @Body() body: ResetPasswordDto,
) {
  return this.authService.resetPassword(body);
}

@Get('verify-email')
@HttpCode(HttpStatus.OK)
async verifyEmail(@Query('token') token: string) {
  return this.authService.verifyEmail(token);
}

@Post('resend-verification')
@HttpCode(HttpStatus.OK)
async resendVerification(
  @Body('email') email: string,
) {
  return this.authService.resendVerification(email);
}

@Post('resend-phone-otp')
resendPhoneOtp(@Body() dto: ResendPhoneOtpDto) {
  return this.authService.resendPhoneOtp(dto.phone);
}

@Post('verify-phone-otp')
verifyPhoneOtp(@Body() dto: VerifyPhoneOtpDto) {
  return this.authService.verifyPhoneOtp(
    dto.phone,
    dto.otp,
  );
}

@Post('google/exchange')
@HttpCode(HttpStatus.OK)
async exchangeGoogleCode(
  @Body('code') code: string,
) {
  return this.authService.exchangeOAuthLoginCode(code);
}


}


