import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import argon2 from 'argon2';
import type { CurrentUserDto } from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { hashRefreshToken } from '../auth/auth.token';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

const USER_PROJECTION = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  province: { select: { id: true, name: true } },
  sellerProfile: {
    select: {
      sellerType: true,
      showroomName: true,
      showroomAddress: true,
      storefrontSlug: true,
      bio: true,
    },
  },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<CurrentUserDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true },
      select: USER_PROJECTION,
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'The authenticated account is no longer available.',
      });
    }

    return user;
  }

  async updateMe(userId: string, dto: UpdateProfileDto): Promise<CurrentUserDto> {
    const hasChanges =
      dto.fullName !== undefined || dto.phone !== undefined || dto.provinceId !== undefined;

    if (!hasChanges) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Provide at least one profile field to update.',
      });
    }

    if (dto.provinceId) {
      const province = await this.prisma.province.findFirst({
        where: { id: dto.provinceId, isActive: true },
        select: { id: true },
      });

      if (!province) {
        throw new NotFoundException({
          code: 'MASTER_DATA_NOT_FOUND',
          message: 'Province was not found.',
        });
      }
    }

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
          ...(dto.provinceId !== undefined ? { provinceId: dto.provinceId } : {}),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          code: 'PHONE_ALREADY_EXISTS',
          message: 'An account with this phone number already exists.',
        });
      }

      throw error;
    }

    return this.getMe(userId);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    currentRefreshToken: string | undefined,
  ): Promise<{ updated: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'The authenticated account is no longer available.',
      });
    }

    const passwordMatches = await argon2
      .verify(user.passwordHash, dto.currentPassword)
      .catch(() => false);

    if (!passwordMatches) {
      throw new UnauthorizedException({
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Current password is incorrect.',
      });
    }

    const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    const currentTokenHash = currentRefreshToken
      ? hashRefreshToken(currentRefreshToken)
      : undefined;

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...(currentTokenHash ? { tokenHash: { not: currentTokenHash } } : {}),
        },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { updated: true };
  }
}
