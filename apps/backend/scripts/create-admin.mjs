import { PrismaClient } from '@prisma/client';
import { hash, argon2id } from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password) {
    throw new Error(
      'ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD are required',
    );
  }

  if (password.length < 12) {
    throw new Error('Admin password must be at least 12 characters');
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    throw new Error('A user with this username or email already exists');
  }

  const hashedPassword = await hash(password, {
    type: argon2id,
  });

  const admin = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      role: 'ADMIN',
      emailVerified: true,
      isBlocked: false,
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
    },
  });

  console.log('Admin account created successfully:');
  console.log(admin);
}

main()
  .catch((error) => {
    console.error('Admin creation failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
