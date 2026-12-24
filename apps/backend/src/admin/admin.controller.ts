
import {
  Controller,
  Get,
  Patch,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import { AdminService } from './admin.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
  ) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  // Get all users.
  @Get('users')
  getUsers() {
    return this.adminService.getUsers();
  }

  @Patch('users/:userId/block')
  blockUser(
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.adminService.blockUser(userId);
  }

  @Patch('users/:userId/unblock')
  unblockUser(
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.adminService.unblockUser(userId);
  }
}
