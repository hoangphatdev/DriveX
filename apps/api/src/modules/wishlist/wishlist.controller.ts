import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import type { WishlistItemDto, WishlistToggleDto } from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
import { AddWishlistDto, WishlistQueryDto } from './wishlist.dto';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
@Roles('BUYER')
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: WishlistQueryDto,
  ): Promise<PaginatedResult<WishlistItemDto>> {
    return this.wishlist.list(user.sub, query.page, query.limit);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  add(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddWishlistDto,
  ): Promise<WishlistToggleDto> {
    return this.wishlist.add(user.sub, dto.listingId);
  }

  @Delete(':listingId')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('listingId', new ParseUUIDPipe()) listingId: string,
  ): Promise<WishlistToggleDto> {
    return this.wishlist.remove(user.sub, listingId);
  }
}
