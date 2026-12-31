
import { PrismaClient } from '@prisma/client';
import { hash, argon2id } from 'argon2';

const prisma = new PrismaClient();

async function createAdmin() {
  const username = process.env.ADMIN_USERNAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password) {
    throw new Error(
      'ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD are required',
    );
  }

  if (password.length < 12) {
    throw new Error('Admin password must be at least 12 characters');
  }

  // Check whether the email or username already exists.
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email },
        { username },
      ],
    },
  });

  if (existingUser) {
    throw new Error(
      'An account with this email or username already exists. No changes made.',
    );
  }

  // Hash password using Argon2id.
  const hashedPassword = await hash(password, {
    type: argon2id,
  });

  // Create admin account.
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
      emailVerified: true,
      isBlocked: true,
    },
  });

  console.log('Admin account created successfully!');
  console.log(admin);
}

try {
  await createAdmin();
} catch (error) {
  console.error('Admin creation failed:', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
