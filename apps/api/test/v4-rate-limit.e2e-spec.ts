import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';

const API = '/api/v1';

// Override the shared e2e setup value (1000) before AppModule/auth.controller is imported.
process.env.AUTH_RATE_LIMIT = '3';

describe('V4 auth rate limit (NFR-03)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const { AppModule } = await import('../src/app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 429 with RATE_LIMITED after the configured login attempts', async () => {
    const responses = [];
    for (let attempt = 0; attempt < 4; attempt += 1) {
      responses.push(
        await request(app.getHttpServer())
          .post(`${API}/auth/login`)
          .send({ email: 'rate-limit-check@drivex.vn', password: 'wrong-password' }),
      );
    }

    expect(responses.slice(0, 3).every((response) => response.status === 401)).toBe(true);
    expect(responses[3]?.status).toBe(429);
    expect(responses[3]?.body.error.code).toBe('RATE_LIMITED');
  });
});
