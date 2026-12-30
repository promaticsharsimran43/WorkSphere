import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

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

@Controller('messaging')
@UseGuards(JwtAuthGuard)
export class MessagingController {
  constructor(
    private readonly messagingService: MessagingService,
  ) {}

  // Create a direct conversation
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

  // Create a group conversation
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

  // Get all conversations of logged-in user
  @Get('conversations')
  getMyConversations(
    @Req() req: AuthenticatedRequest,
  ) {
    return this.messagingService.getMyConversations(
      req.user.id,
    );
  }

  // Send a message
  @Post(':conversationId/messages')
  sendMessage(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagingService.sendMessage(
      req.user.id,
      conversationId,
      dto.content,
    );
  }

  // Get messages with pagination
  @Get(':conversationId/messages')
  getMessages(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Query() query: GetMessagesQueryDto,
  ) {
    return this.messagingService.getMessages(
      req.user.id,
      conversationId,
      query.page,
      query.limit,
    );
  }

  @Get('users/search')
searchUsers(
  @Req() req: AuthenticatedRequest,
  @Query('q') query: string,
) {
  return this.messagingService.searchUsers(req.user.id, query);
}
}