import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, type User } from '@prisma/client';
import argon2 from 'argon2';
import { DAY_MS } from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { slugify } from '../../common/utils/slugify';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  createRefreshToken,
  hashRefreshToken,
  type RequestMeta,
} from './auth.token';

const REFRESH_TOKEN_TTL_MS = 7 * DAY_MS;

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: User['role'];
  provinceId: string | null;
}

export interface IssuedSession {
  user: SessionUser;
  accessToken: string;
  refreshToken: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto, meta: RequestMeta): Promise<IssuedSession> {
    await this.assertUniqueCredentials(dto.email, dto.phone);

    if (dto.provinceId) {
      await this.assertProvinceExists(dto.provinceId);
    }

    if (dto.role === 'DEALER') {
      if (!dto.seller?.showroomName?.trim() || !dto.seller?.showroomAddress?.trim()) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Showroom name and showroom address are required for dealership accounts.',
        });
      }
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const sellerType =
      dto.role === 'DEALER'
        ? 'DEALERSHIP'
        : dto.role === 'INDIVIDUAL_SELLER'
          ? 'INDIVIDUAL'
          : null;
    const slugSource =
      dto.role === 'DEALER' ? (dto.seller?.showroomName ?? dto.fullName) : dto.fullName;
    const storefrontSlug = sellerType
      ? await this.uniqueStorefrontSlug(slugSource)
      : undefined;

    let user: User;

    try {
      user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            fullName: dto.fullName,
            email: dto.email,
            phone: dto.phone,
            passwordHash,
            role: dto.role,
            provinceId: dto.provinceId ?? null,
          },
        });

        if (sellerType && storefrontSlug) {
          await tx.sellerProfile.create({
            data: {
              userId: created.id,
              sellerType,
              showroomName:
                sellerType === 'DEALERSHIP' ? dto.seller?.showroomName?.trim() : null,
              showroomAddress:
                sellerType === 'DEALERSHIP' ? dto.seller?.showroomAddress?.trim() : null,
              storefrontSlug,
              bio: dto.seller?.bio?.trim() || null,
            },
          });
        }

        return created;
      });
    } catch (error) {
      this.rethrowUniqueViolation(error);
      throw error;
    }

    const tokens = await this.issueTokens(user, meta);

    return { user: toSessionUser(user), ...tokens };
  }

  async login(dto: LoginDto, meta: RequestMeta): Promise<IssuedSession> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect.',
      });
    }

    const passwordMatches = await argon2
      .verify(user.passwordHash, dto.password)
      .catch(() => false);

    if (!passwordMatches) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect.',
      });
    }

    if (!user.isActive) {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: 'This account has been disabled.',
      });
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.issueTokens(user, meta);

    return { user: toSessionUser(user), ...tokens };
  }

  async rotateRefreshToken(
    rawToken: string | undefined,
    meta: RequestMeta,
  ): Promise<{ user: SessionUser } & TokenPair> {
    if (!rawToken) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Refresh token is missing.',
      });
    }

    const tokenHash = hashRefreshToken(rawToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Refresh token is invalid.',
      });
    }

    if (stored.revokedAt) {
      await this.revokeAllActiveTokens(stored.userId);
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REUSED',
        message: 'Refresh token reuse detected; all sessions were revoked.',
      });
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Refresh token has expired.',
      });
    }

    if (!stored.user.isActive) {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: 'This account has been disabled.',
      });
    }

    const nextRefreshToken = createRefreshToken();
    const nextTokenHash = hashRefreshToken(nextRefreshToken);

    try {
      await this.prisma.$transaction(async (tx) => {
        const revoked = await tx.refreshToken.updateMany({
          where: { id: stored.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });

        if (revoked.count === 0) {
          throw new RefreshTokenReusedError();
        }

        const created = await tx.refreshToken.create({
          data: {
            userId: stored.userId,
            tokenHash: nextTokenHash,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
            userAgent: meta.userAgent,
            ip: meta.ip,
          },
        });

        await tx.refreshToken.update({
          where: { id: stored.id },
          data: { replacedById: created.id },
        });
      });
    } catch (error) {
      if (error instanceof RefreshTokenReusedError) {
        await this.revokeAllActiveTokens(stored.userId);
        throw new UnauthorizedException({
          code: 'REFRESH_TOKEN_REUSED',
          message: 'Refresh token reuse detected; all sessions were revoked.',
        });
      }

      throw error;
    }

    const accessToken = await this.signAccessToken(stored.user);

    return {
      user: toSessionUser(stored.user),
      accessToken,
      refreshToken: nextRefreshToken,
    };
  }

  async logout(rawToken: string | undefined): Promise<{ loggedOut: true }> {
    if (rawToken) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: hashRefreshToken(rawToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return { loggedOut: true };
  }

  private async issueTokens(user: User, meta: RequestMeta): Promise<TokenPair> {
    const refreshToken = createRefreshToken();
    const accessToken = await this.signAccessToken(user);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        userAgent: meta.userAgent,
        ip: meta.ip,
      },
    });

    return { accessToken, refreshToken };
  }

  private signAccessToken(user: User): Promise<string> {
    return this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }

  private async revokeAllActiveTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async assertUniqueCredentials(email: string, phone: string): Promise<void> {
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] },
      select: { email: true, phone: true },
    });

    if (!existing) {
      return;
    }

    if (existing.email === email) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'An account with this email already exists.',
      });
    }

    throw new ConflictException({
      code: 'PHONE_ALREADY_EXISTS',
      message: 'An account with this phone number already exists.',
    });
  }

  private async assertProvinceExists(provinceId: string): Promise<void> {
    const province = await this.prisma.province.findFirst({
      where: { id: provinceId, isActive: true },
      select: { id: true },
    });

    if (!province) {
      throw new NotFoundException({
        code: 'MASTER_DATA_NOT_FOUND',
        message: 'Province was not found.',
      });
    }
  }

  private async uniqueStorefrontSlug(source: string): Promise<string> {
    const base = slugify(source) || 'seller';
    let candidate = base;
    let suffix = 2;

    while (
      await this.prisma.sellerProfile.findUnique({
        where: { storefrontSlug: candidate },
        select: { userId: true },
      })
    ) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }

  private rethrowUniqueViolation(error: unknown): void {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
      return;
    }

    const target = error.meta?.target;
    const fields = Array.isArray(target) ? target.join(',') : String(target ?? '');

    if (fields.includes('email')) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'An account with this email already exists.',
      });
    }

    if (fields.includes('phone')) {
      throw new ConflictException({
        code: 'PHONE_ALREADY_EXISTS',
        message: 'An account with this phone number already exists.',
      });
    }
  }
}

class RefreshTokenReusedError extends Error {}

function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    provinceId: user.provinceId,
  };
}
