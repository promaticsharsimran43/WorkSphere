
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  getDashboard() {
    return {
      success: true,
      message: 'Welcome to WorkSphere Admin Dashboard',
      role: 'ADMIN',
    };
  }

  // Get all users for the admin dashboard.
  async getUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isBlocked: true,
        emailVerified: true,
        isPhoneVerified: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      success: true,
      count: users.length,
      users,
    };
  }

  // Block a user and revoke all active sessions and refresh tokens.
  async blockUser(userId: number) {
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          email: true,
          isBlocked: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (user.isBlocked) {
        throw new BadRequestException('User is already blocked');
      }

      await tx.user.update({
        where: { id: userId },
        data: { isBlocked: true },
      });

      await tx.session.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      await tx.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      return {
        success: true,
        message: 'User blocked successfully',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          isBlocked: true,
        },
      };
    });
  }

  // Unblock a user without restoring old sessions.
  async unblockUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        isBlocked: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isBlocked) {
      throw new BadRequestException('User is not blocked');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        isBlocked: false,
      },
      select: {
        id: true,
        username: true,
        email: true,
        isBlocked: true,
      },
    });

    return {
      success: true,
      message: 'User unblocked successfully',
      user: updatedUser,
    };
  }
}
