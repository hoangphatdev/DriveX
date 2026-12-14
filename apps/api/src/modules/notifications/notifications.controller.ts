import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import type {
  MarkAlertReadResponseDto,
  PriceDropAlertListDto,
  UnreadAlertCountDto,
} from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/request';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@Roles('BUYER')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  /** `GET /notifications/price-drops` — #62. */
  @Get('price-drops')
  list(@CurrentUser() user: AuthenticatedUser): Promise<PriceDropAlertListDto> {
    return this.notifications.list(user.sub);
  }

  /** `GET /notifications/unread-count` — #64. */
  @Get('unread-count')
  countUnread(@CurrentUser() user: AuthenticatedUser): Promise<UnreadAlertCountDto> {
    return this.notifications.countUnread(user.sub);
  }

  /** `POST /notifications/price-drops/:id/read` — #63. */
  @Post('price-drops/:id/read')
  @HttpCode(HttpStatus.OK)
  markRead(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MarkAlertReadResponseDto> {
    return this.notifications.markRead(user.sub, id);
  }
}
