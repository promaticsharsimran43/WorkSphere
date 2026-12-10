
import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { SignupDto } from './dto/signup.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { UseGuards, Get, Req } from '@nestjs/common';
import { Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  async signup(@Body() body: SignupDto) {
    return this.authService.signup(body);
  }

 @Post('login')
async login(@Body() body: LoginDto) {
  console.log('Login email received:', body?.email);
  console.log('Login body keys:', Object.keys(body ?? {}));

  return this.authService.login(body);
}

// @Post('login')
// async login(@Body() body: LoginDto) {
//   return this.authService.login(body);
// }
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

}
