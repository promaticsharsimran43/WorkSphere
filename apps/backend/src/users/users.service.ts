
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // GET all users
  async findAll() {
    return this.prisma.user.findMany();
  }

  // GET user by ID
  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  //create
  async create(data: {
  name: string;
  email: string;
  password: string;
}) {
  return this.prisma.user.create({
    data,
  });
}

  // UPDATE user
  async update(
    id: number,
    data: { name?: string; email?: string },
  ) {
    await this.findOne(id);

    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  // DELETE user
  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.user.delete({
      where: { id },
    });
  }
}
