
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { unlink } from 'node:fs/promises';
import { join, basename } from 'node:path';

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

 async sendMessage(
  senderId: number,
  conversationId: number,
  content?: string,
  files: Express.Multer.File[] = [],
) {
  const messageContent = content?.trim() ?? '';

  // Require either text or at least one attachment.
  if (!messageContent && files.length === 0) {
    throw new BadRequestException(
      'Message must contain text or an attachment',
    );
  }

  if (messageContent.length > 10000) {
    throw new BadRequestException(
      'Message cannot exceed 10000 characters',
    );
  }

  if (files.length > 10) {
    throw new BadRequestException(
      'Maximum 10 attachments allowed',
    );
  }

  try {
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

    if (
      conversation.members.some(
        (member) => member.user.isBlocked,
      )
    ) {
      throw new ForbiddenException(
        'Messaging is unavailable because a participant is blocked',
      );
    }

    // Create message and all attachment records together.
    return await this.prisma.message.create({
      data: {
        conversationId,
        senderId,
        content: messageContent,

        attachments: {
          create: files.map((file) => ({
            originalName: basename(file.originalname),
            storedName: file.filename,
            mimeType: file.mimetype,
            size: file.size,

            url: `/messaging/attachments/${file.filename}`,

            type: file.mimetype.startsWith('image/')
              ? 'IMAGE'
              : file.mimetype.startsWith('video/')
                ? 'VIDEO'
                : 'DOCUMENT',
          })),
        },
      },

      include: {
        sender: {
          select: {
            id: true,
            username: true,
          },
        },
        attachments: true,
      },
    });
  } catch (error) {
    // Clean up uploaded files if validation or database
    // persistence fails.
    await Promise.all(
      files.map(async (file) => {
        if (file.path) {
          try {
            await unlink(file.path);
          } catch {
            // Ignore missing files during cleanup.
          }
        }
      }),
    );

    throw error;
  }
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
    attachments: true,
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
          where: {
            deletedAt: null,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                username: true,
              },
            },
            attachments: true,
          },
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

// Retrieve an attachment only if the user belongs
// to its conversation.
async getAttachmentForUser(
  userId: number,
  storedName: string,
) {
  await this.validateUser(userId);

  // Only accept generated UUID filenames.
  if (
    !/^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|mp4|webm|mov|pdf|doc|docx|xls|xlsx|txt)$/i.test(
      storedName,
    )
  ) {
    throw new NotFoundException('Attachment not found');
  }

  const attachment =
    await this.prisma.messageAttachment.findUnique({
      where: { storedName },
      include: {
        message: {
          include: {
            conversation: {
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
            },
          },
        },
      },
    });

  if (!attachment || attachment.message.deletedAt) {
    throw new NotFoundException(
      'Attachment not found',
    );
  }

  const members =
    attachment.message.conversation.members;

  const isMember = members.some(
    (member) => member.userId === userId,
  );

  if (!isMember) {
    throw new ForbiddenException(
      'You cannot access this attachment',
    );
  }

  if (members.some((member) => member.user.isBlocked)) {
    throw new ForbiddenException(
      'Attachment access is unavailable because a participant is blocked',
    );
  }

  return {
    storedName: attachment.storedName,
    originalName: attachment.originalName,
    mimeType: attachment.mimeType,
    type: attachment.type,
  };
}

}
