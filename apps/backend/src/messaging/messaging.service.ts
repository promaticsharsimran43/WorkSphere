
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MessagingService {
  constructor(private readonly prisma: PrismaService) {}

  // Check whether an account exists and is allowed to use messaging
  private async validateUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        isBlocked: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isBlocked) {
      throw new ForbiddenException(
        'Blocked users cannot access messaging',
      );
    }

    return user;
  }

  // Create or retrieve a direct conversation
  async createDirectConversation(
    currentUserId: number,
    otherUserId: number,
  ) {
    if (currentUserId === otherUserId) {
      throw new BadRequestException(
        'You cannot create a conversation with yourself',
      );
    }

    const [currentUser, otherUser] = await Promise.all([
      this.validateUser(currentUserId),
      this.validateUser(otherUserId),
    ]);

    const directKey = [currentUserId, otherUserId]
      .sort((a, b) => a - b)
      .join('_');

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.conversation.findUnique({
        where: { directKey },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
      });

      if (existing) {
        return existing;
      }

      return tx.conversation.create({
        data: {
          type: 'DIRECT',
          directKey,
          members: {
            create: [
              { userId: currentUser.id },
              { userId: otherUser.id },
            ],
          },
        },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
      });
    });
  }

  // Create a group conversation
  async createGroupConversation(
    currentUserId: number,
    name: string,
    memberIds: number[],
  ) {
    const groupName = name?.trim();

    if (!groupName) {
      throw new BadRequestException(
        'Group name is required',
      );
    }

    if (groupName.length > 100) {
      throw new BadRequestException(
        'Group name cannot exceed 100 characters',
      );
    }

    const uniqueMemberIds = [
      ...new Set([...memberIds, currentUserId]),
    ];

    if (uniqueMemberIds.length < 3) {
      throw new BadRequestException(
        'A group must contain at least three users',
      );
    }

    if (uniqueMemberIds.length > 100) {
      throw new BadRequestException(
        'A group cannot contain more than 100 users',
      );
    }

    await Promise.all(
      uniqueMemberIds.map((id) => this.validateUser(id)),
    );

    return this.prisma.conversation.create({
      data: {
        type: 'GROUP',
        name: groupName,
        members: {
          create: uniqueMemberIds.map((userId) => ({
            userId,
            role:
              userId === currentUserId
                ? 'ADMIN'
                : 'MEMBER',
          })),
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
      },
    });
  }

  // Send a message
  async sendMessage(
    senderId: number,
    conversationId: number,
    content: string,
  ) {
    const messageContent = content?.trim();

    if (!messageContent) {
      throw new BadRequestException(
        'Message cannot be empty',
      );
    }

    if (messageContent.length > 10000) {
      throw new BadRequestException(
        'Message cannot exceed 10000 characters',
      );
    }

    await this.validateUser(senderId);

    const conversation =
      await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  isBlocked: true,
                },
              },
            },
          },
        },
      });

    if (!conversation) {
      throw new NotFoundException(
        'Conversation not found',
      );
    }

    const senderIsMember = conversation.members.some(
      (member) => member.userId === senderId,
    );

    if (!senderIsMember) {
      throw new ForbiddenException(
        'You are not a member of this conversation',
      );
    }

    // Prevent messaging when another participant is blocked.
    if (
      conversation.members.some(
        (member) => member.user.isBlocked,
      )
    ) {
      throw new ForbiddenException(
        'Messaging is unavailable because a participant is blocked',
      );
    }

    return this.prisma.message.create({
      data: {
        conversationId,
        senderId,
        content: messageContent,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
  }

  // Retrieve messages with pagination
  async getMessages(
    userId: number,
    conversationId: number,
    page = 1,
    limit = 30,
  ) {
    await this.validateUser(userId);

    const membership =
      await this.prisma.conversationMember.findUnique({
        where: {
          conversationId_userId: {
            conversationId,
            userId,
          },
        },
      });

    if (!membership) {
      throw new ForbiddenException(
        'You cannot access this conversation',
      );
    }

    const safePage = Math.max(1, page);
    const safeLimit = Math.min(
      100,
      Math.max(1, limit),
    );

    const messages = await this.prisma.message.findMany({
      where: {
        conversationId,
        deletedAt: null,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      include: {
        sender: {
          select: {
            id: true,
            username: true,
          },
        },
        reads: true,
      },
    });

    const total = await this.prisma.message.count({
      where: {
        conversationId,
        deletedAt: null,
      },
    });

    return {
      messages: messages.reverse(),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  // Retrieve all conversations belonging to a user
  async getMyConversations(userId: number) {
    await this.validateUser(userId);

    return this.prisma.conversation.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
        messages: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  // Search employees by username
async searchUsers(
  currentUserId: number,
  query: string,
) {
  const search = query?.trim();

  if (!search || search.length < 2) {
    return [];
  }

  return this.prisma.user.findMany({
    where: {
      id: {
        not: currentUserId,
      },
      username: {
        contains: search,
        mode: 'insensitive',
      },
      isBlocked: false,
    },
    select: {
      id: true,
      username: true,
      designation: true,
      department: true,
    },
    take: 20,
    orderBy: {
      username: 'asc',
    },
  });
}
async searchUsers(currentUserId: number, query: string) {
  const search = query?.trim();

  // Do not search if fewer than 2 characters are entered.
  if (!search || search.length < 2) {
    return [];
  }

  return this.prisma.user.findMany({
    where: {
      id: {
        not: currentUserId,
      },
      username: {
        contains: search,
        mode: 'insensitive',
      },
      isBlocked: false,
    },
    select: {
      id: true,
      username: true,
      designation: true,
      department: true,
    },
    take: 20,
    orderBy: {
      username: 'asc',
    },
  });
}
}
