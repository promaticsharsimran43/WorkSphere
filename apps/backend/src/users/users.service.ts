
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { hash, argon2id } from 'argon2';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // Get all users
  async findAll() {
    return this.prisma.user.findMany({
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
  }

  // Get one user
  async findOne(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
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
  }

  // Create user
  async create(data: {
    username: string;
    email: string;
    password: string;
    designation: string;
    department: string;
  }) {
    const hashedPassword = await hash(data.password, {
      type: argon2id,
    });

    return this.prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        password: hashedPassword,
        designation: data.designation,
        department: data.department,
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
  }

  // Update user
  async update(
    id: number,
    data: Partial<{
      username: string;
      email: string;
      password: string;
      designation: string;
      department: string;
    }>,
  ) {
    const updateData = { ...data };

    if (updateData.password) {
      updateData.password = await hash(updateData.password, {
        type: argon2id,
      });
    }

    return this.prisma.user.update({
      where: { id },
      data: updateData,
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
  }

  // Delete user
  async remove(id: number) {
    return this.prisma.user.delete({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
      },
    });
  }
}
