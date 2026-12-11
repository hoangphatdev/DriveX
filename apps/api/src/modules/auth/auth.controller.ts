import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { AuthSessionDto } from '@drivex/shared';
import {
  clearAuthCookies,
  readRefreshToken,
  setAuthCookies,
} from '../../common/auth/cookies';
import { Public } from '../../common/decorators/public.decorator';
import type { DriveXRequest } from '../../common/types/request';
import { AuthService, type IssuedSession } from './auth.service';
import type { RequestMeta } from './auth.token';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

function requestMeta(request: Request): RequestMeta {
  return {
    userAgent: request.header('user-agent')?.slice(0, 300),
    ip: request.ip,
  };
}

function toSessionPayload(session: IssuedSession): AuthSessionDto {
  return {
    user: {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
      phone: session.user.phone,
      role: session.user.role,
      provinceId: session.user.provinceId,
    },
  };
}

const AUTH_RATE_LIMIT = Number(process.env.AUTH_RATE_LIMIT ?? 10);

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: AUTH_RATE_LIMIT, ttl: 60_000 } })
  @Post('register')
  @HttpCode(201)
  async register(
    @Body() dto: RegisterDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionDto> {
    const session = await this.auth.register(dto, requestMeta(request));
    setAuthCookies(response, session.accessToken, session.refreshToken);
    return toSessionPayload(session);
  }

  @Public()
  @Throttle({ default: { limit: AUTH_RATE_LIMIT, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionDto> {
    const session = await this.auth.login(dto, requestMeta(request));
    setAuthCookies(response, session.accessToken, session.refreshToken);
    return toSessionPayload(session);
  }

  @Public()
  @Throttle({ default: { limit: AUTH_RATE_LIMIT, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionDto> {
    const session = await this.auth.rotateRefreshToken(
      readRefreshToken(request),
      requestMeta(request),
    );
    setAuthCookies(response, session.accessToken, session.refreshToken);
    return toSessionPayload(session);
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() request: DriveXRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ loggedOut: true }> {
    const result = await this.auth.logout(readRefreshToken(request));
    clearAuthCookies(response);
    return result;
  }
}
