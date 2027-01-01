
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PrismaService } from '../prisma/prisma.service.js';
import { MessagingService } from './messaging.service.js';

interface SocketUser {
  sub: number;
  email: string;
  role: string;
}

interface ConversationPayload {
  conversationId: number;
}

interface SearchPayload {
  query: string;
}

interface DirectConversationPayload {
  otherUserId: number;
}

interface GroupConversationPayload {
  name: string;
  memberIds: number[];
}

interface MessagesPayload {
  conversationId: number;
  page?: number;
  limit?: number;
}

interface SendMessagePayload {
  conversationId: number;
  content?: string;
}

interface AttachmentPayload {
  storedName: string;
}

const UPLOAD_DIR = join(
  process.cwd(),
  'storage',
  'messaging',
);

@WebSocketGateway({
  cors: {
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ],
    credentials: true,
  },
})
export class MessagingGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly messagingService: MessagingService,
  ) {}

  // ==========================================
  // HELPER: GET AUTHENTICATED USER
  // ==========================================

  private getUserId(client: Socket): number {
    const userId = client.data.userId;

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new Error('Unauthenticated socket');
    }

    return userId;
  }

  // ==========================================
  // HELPER: STANDARD ACKNOWLEDGEMENT
  // ==========================================

  private errorResponse(error: unknown) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong',
    };
  }

  // ==========================================
  // 1. AUTHENTICATE SOCKET CONNECTION
  // ==========================================


  // ==========================================
  // AUTHENTICATE BEFORE SOCKET CONNECTION
  // ==========================================

  afterInit(server: Server): void {
    server.use(async (client, next) => {
      try {
        let token = client.handshake.auth?.token as
          | string
          | undefined;

        if (!token) {
          const authorization =
            client.handshake.headers.authorization;

          if (authorization?.startsWith('Bearer ')) {
            token = authorization.substring(7);
          }
        }

        if (!token) {
          return next(new Error('Access token is missing'));
        }

        const payload =
          await this.jwtService.verifyAsync<SocketUser>(
            token,
          );

        if (!Number.isInteger(payload.sub)) {
          return next(new Error('Invalid access token'));
        }

        const user = await this.prisma.user.findUnique({
          where: {
            id: payload.sub,
          },
          select: {
            id: true,
            isBlocked: true,
          },
        });

        if (!user || user.isBlocked) {
          return next(
            new Error('User is not allowed to connect'),
          );
        }

        // Set user ID BEFORE accepting connection.
        client.data.userId = user.id;

        next();
      } catch {
        next(
          new Error(
            'Authentication failed. Please reconnect.',
          ),
        );
      }
    });
  }

  // ==========================================
  // CONNECTION SUCCESS
  // ==========================================

  handleConnection(client: Socket): void {
    console.log(
      `Socket connected: user ${client.data.userId}, socket ${client.id}`,
    );
  }

  // ==========================================
  // DISCONNECT
  // ==========================================

  handleDisconnect(client: Socket): void {
    console.log(`Socket disconnected: ${client.id}`);
  }



  // ==========================================
  // 3. GET MY CONVERSATIONS
  // Event: conversation:list
  // ==========================================

  @SubscribeMessage('conversation:list')
  async getMyConversations(
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const userId = this.getUserId(client);

      const conversations =
        await this.messagingService.getMyConversations(
          userId,
        );

      return {
        success: true,
        data: conversations,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 4. SEARCH EMPLOYEES
  // Event: users:search
  // ==========================================

  @SubscribeMessage('users:search')
  async searchUsers(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SearchPayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const users =
        await this.messagingService.searchUsers(
          userId,
          payload?.query ?? '',
        );

      return {
        success: true,
        data: users,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 5. CREATE DIRECT CONVERSATION
  // Event: conversation:create-direct
  // ==========================================

  @SubscribeMessage('conversation:create-direct')
  async createDirectConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: DirectConversationPayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const conversation =
        await this.messagingService.createDirectConversation(
          userId,
          Number(payload?.otherUserId),
        );

      return {
        success: true,
        data: conversation,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 6. CREATE GROUP CONVERSATION
  // Event: conversation:create-group
  // ==========================================

  @SubscribeMessage('conversation:create-group')
  async createGroupConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: GroupConversationPayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const conversation =
        await this.messagingService.createGroupConversation(
          userId,
          payload?.name,
          payload?.memberIds,
        );

      return {
        success: true,
        data: conversation,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 7. GET CONVERSATION MESSAGES
  // Event: conversation:messages
  // ==========================================

  @SubscribeMessage('conversation:messages')
  async getMessages(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: MessagesPayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const conversationId =
        Number(payload?.conversationId);

      const result =
        await this.messagingService.getMessages(
          userId,
          conversationId,
          payload?.page ?? 1,
          payload?.limit ?? 30,
        );

      return {
        success: true,
        data: result,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 8. SEND MESSAGE
  // Event: message:send
  // ==========================================

  @SubscribeMessage('message:send')
  async sendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SendMessagePayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const conversationId =
        Number(payload?.conversationId);

      // Existing service handles:
      // - User validation
      // - Conversation membership
      // - Blocked-user restrictions
      // - Text validation
      // - Database persistence

      const savedMessage =
        await this.messagingService.sendMessage(
          userId,
          conversationId,
          payload?.content,
          [],
        );

      // Broadcast only after successful database save.
      await this.broadcastMessage(
  conversationId,
  savedMessage,
);

      return {
        success: true,
        data: savedMessage,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 9. JOIN CONVERSATION ROOM
  // Event: conversation:join
  // ==========================================

  @SubscribeMessage('conversation:join')
  async joinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: ConversationPayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const conversationId =
        Number(payload?.conversationId);

      if (
        !Number.isInteger(conversationId) ||
        conversationId <= 0
      ) {
        throw new Error('Invalid conversation ID');
      }

      // Service verifies conversation membership.
      await this.messagingService.getMessages(
        userId,
        conversationId,
        1,
        1,
      );

      await client.join(
        `conversation:${conversationId}`,
      );

      return {
        success: true,
        conversationId,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 10. LEAVE CONVERSATION ROOM
  // Event: conversation:leave
  // ==========================================

  @SubscribeMessage('conversation:leave')
  async leaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: ConversationPayload,
  ) {
    try {
      this.getUserId(client);

      const conversationId =
        Number(payload?.conversationId);

      if (
        !Number.isInteger(conversationId) ||
        conversationId <= 0
      ) {
        throw new Error('Invalid conversation ID');
      }

      await client.leave(
        `conversation:${conversationId}`,
      );

      return {
        success: true,
        conversationId,
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 11. DOWNLOAD ATTACHMENT
  // Event: attachment:download
  // ==========================================

  @SubscribeMessage('attachment:download')
  async downloadAttachment(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: AttachmentPayload,
  ) {
    try {
      const userId = this.getUserId(client);

      const attachment =
        await this.messagingService.getAttachmentForUser(
          userId,
          payload?.storedName,
        );

      const filePath = join(
        UPLOAD_DIR,
        attachment.storedName,
      );

      const fileData = await readFile(filePath);

      return {
        success: true,
        data: {
          originalName: attachment.originalName,
          mimeType: attachment.mimeType,
          type: attachment.type,
          buffer: fileData,
        },
      };

    } catch (error) {
      return this.errorResponse(error);
    }
  }

  // ==========================================
  // 12. BROADCAST SAVED MESSAGE
  // ==========================================

 async broadcastMessage(
  conversationId: number,
  message: unknown,
): Promise<void> {
  // Find every member of this conversation.
  const members =
    await this.prisma.conversationMember.findMany({
      where: {
        conversationId,
      },
      select: {
        userId: true,
      },
    });

  // Send the message to each member's personal room.
  for (const member of members) {
    this.server
      .to(`user:${member.userId}`)
      .emit('message:new', message);
  }

  
}
}
