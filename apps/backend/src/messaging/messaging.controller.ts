import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';

import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { MessagingGateway } from './messaging.gateway.js';
import type { Request, Response } from 'express';

import {
  existsSync,
  mkdirSync,
} from 'node:fs';

import { extname, join, basename } from 'node:path';
import { randomUUID } from 'node:crypto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { MessagingService } from './messaging.service.js';

import { CreateDirectConversationDto } from './dto/create-direct-conversation.dto.js';
import { CreateGroupConversationDto } from './dto/create-group-conversation.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { GetMessagesQueryDto } from './dto/get-messages-query.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: number;
    email: string;
    role: string;
  };
}

const UPLOAD_DIR = join(process.cwd(), 'storage', 'messaging');

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_FILES = 10;

const ALLOWED_FILES: Record<
  string,
  { mimeTypes: string[]; type: 'IMAGE' | 'VIDEO' | 'DOCUMENT' }
> = {
  '.jpg': { mimeTypes: ['image/jpeg'], type: 'IMAGE' },
  '.jpeg': { mimeTypes: ['image/jpeg'], type: 'IMAGE' },
  '.png': { mimeTypes: ['image/png'], type: 'IMAGE' },
  '.webp': { mimeTypes: ['image/webp'], type: 'IMAGE' },
  '.gif': { mimeTypes: ['image/gif'], type: 'IMAGE' },

  '.mp4': { mimeTypes: ['video/mp4'], type: 'VIDEO' },
  '.webm': { mimeTypes: ['video/webm'], type: 'VIDEO' },
  '.mov': { mimeTypes: ['video/quicktime'], type: 'VIDEO' },

  '.pdf': { mimeTypes: ['application/pdf'], type: 'DOCUMENT' },
  '.doc': { mimeTypes: ['application/msword'], type: 'DOCUMENT' },
  '.docx': {
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    type: 'DOCUMENT',
  },
  '.xls': { mimeTypes: ['application/vnd.ms-excel'], type: 'DOCUMENT' },
  '.xlsx': {
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
    type: 'DOCUMENT',
  },
  '.txt': { mimeTypes: ['text/plain'], type: 'DOCUMENT' },
};

@Controller('messaging')
@UseGuards(JwtAuthGuard)
export class MessagingController {
  constructor(
   private readonly messagingService: MessagingService,
    private readonly messagingGateway: MessagingGateway,
  ) {}

  @Post('direct')
  createDirectConversation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateDirectConversationDto,
  ) {
    return this.messagingService.createDirectConversation(
      req.user.id,
      dto.otherUserId,
    );
  }

  @Post('groups')
  createGroupConversation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateGroupConversationDto,
  ) {
    return this.messagingService.createGroupConversation(
      req.user.id,
      dto.name,
      dto.memberIds,
    );
  }

  @Get('conversations')
  getMyConversations(
    @Req() req: AuthenticatedRequest,
  ) {
    return this.messagingService.getMyConversations(
      req.user.id,
    );
  }


  // Secure attachment download
  @Get('attachments/:storedName')
  async downloadAttachment(
    @Req() req: AuthenticatedRequest,
    @Param('storedName') storedName: string,
    @Res() res: Response,
  ) {
    const attachment =
      await this.messagingService.getAttachmentForUser(
        req.user.id,
        storedName,
      );

    const filePath = join(UPLOAD_DIR, attachment.storedName);

    if (!existsSync(filePath)) {
      throw new BadRequestException(
        'Attachment file is missing',
      );
    }

    const isMedia =
      attachment.type === 'IMAGE' ||
      attachment.type === 'VIDEO';

    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${isMedia ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`,
    );
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(filePath);
  }

  

  // ==========================================
  // SEARCH EMPLOYEES
  // ==========================================

  @Get('users/search')
  searchUsers(
    @Req() req: AuthenticatedRequest,
    @Query('q') query: string,
  ) {
    return this.messagingService.searchUsers(
      req.user.id,
      query,
    );
  }

  // ==========================================
  // GET CONVERSATION MESSAGES
  // ==========================================

  // Send text, attachments, or both.
  // After saving, broadcast the message through Socket.IO.
  @Post(':conversationId/messages')
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES, {
      storage: diskStorage({
        destination: (_req, _file, callback) => {
          try {
            mkdirSync(UPLOAD_DIR, { recursive: true });
            callback(null, UPLOAD_DIR);
          } catch {
            callback(
              new Error('Unable to create upload directory'),
              UPLOAD_DIR,
            );
          }
        },

        filename: (_req, file, callback) => {
          callback(
            null,
            `${randomUUID()}${extname(file.originalname).toLowerCase()}`,
          );
        },
      }),

      limits: {
        fileSize: MAX_FILE_SIZE,
        files: MAX_FILES,
      },

      fileFilter: (_req, file, callback) => {
        const extension = extname(file.originalname).toLowerCase();
        const allowed = ALLOWED_FILES[extension];

        if (
          !allowed ||
          !allowed.mimeTypes.includes(file.mimetype)
        ) {
          return callback(
            new BadRequestException(
              `File type not allowed: ${basename(file.originalname)}`,
            ),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  async sendMessage(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Body() dto: SendMessageDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    // 1. Save message in PostgreSQL.
    const savedMessage =
      await this.messagingService.sendMessage(
        req.user.id,
        conversationId,
        dto.content,
        files ?? [],
      );

    // 2. Broadcast only after successful database save.
    await this.messagingGateway.broadcastMessage(
  conversationId,
  savedMessage,
);

    // 3. Return saved message to the sender.
    return savedMessage;
  }
}