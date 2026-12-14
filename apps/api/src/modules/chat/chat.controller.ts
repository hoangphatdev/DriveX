import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import type { ChatMessageDto, ChatThreadDto } from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { paginate, type PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
import { CreateThreadDto } from './chat.dto';
import { ChatService } from './chat.service';

@Controller()
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /** `POST /chat/threads` — #75 (idempotent open). */
  @Post('chat/threads')
  @Roles('BUYER')
  @HttpCode(HttpStatus.CREATED)
  createThread(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateThreadDto,
  ): Promise<ChatThreadDto> {
    return this.chat.createThread(user, dto.listingId);
  }

  /** `GET /chat/threads` — #76. */
  @Get('chat/threads')
  @Roles('BUYER', 'INDIVIDUAL_SELLER', 'DEALER', 'ADMIN')
  listThreads(@CurrentUser() user: AuthenticatedUser): Promise<ChatThreadDto[]> {
    return this.chat.listThreads(user);
  }

  /** `GET /chat/threads/:id/messages` — #77. */
  @Get('chat/threads/:id/messages')
  @Roles('BUYER', 'INDIVIDUAL_SELLER', 'DEALER', 'ADMIN')
  async listMessages(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedResult<ChatMessageDto>> {
    const result = await this.chat.listMessages(user, id, query.page, query.limit);
    return paginate(result.messages, result.total, query.page, query.limit);
  }
}
