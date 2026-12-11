import { Body, Controller, Get, HttpCode, Patch, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { CurrentUserDto } from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { readRefreshToken } from '../../common/auth/cookies';
import type { AuthenticatedUser } from '../../common/types/request';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  getMe(@CurrentUser() user: AuthenticatedUser): Promise<CurrentUserDto> {
    return this.users.getMe(user.sub);
  }

  @Patch()
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<CurrentUserDto> {
    return this.users.updateMe(user.sub, dto);
  }

  @Patch('password')
  @HttpCode(200)
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() request: Request,
  ): Promise<{ updated: true }> {
    return this.users.changePassword(user.sub, dto, readRefreshToken(request));
  }
}
