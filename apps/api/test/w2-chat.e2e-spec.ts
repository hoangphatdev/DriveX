import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';

async function login(app: NestExpressApplication, email: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post(`${API}/auth/login`)
    .send({ email, password: 'DriveX@12345' });
  const raw = response.headers['set-cookie'];
  const cookies = (Array.isArray(raw) ? raw : raw ? [raw] : []) as string[];
  const cookie = cookies
    .map((value) => value.split(';')[0] ?? '')
    .find((value) => value.startsWith('access_token='));
  if (!cookie) throw new Error(`login failed for ${email}`);
  return cookie;
}

describe('W2 Chat threads endpoints #75-#77 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let buyerCookie: string;
  let sellerCookie: string;
  let outsiderCookie: string;
  let listingId: string;
  let threadId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = app.get(PrismaService);
    buyerCookie = await login(app, 'tuan.nguyen@drivex.vn');
    sellerCookie = await login(app, 'sales@hoangnamauto.vn');
    outsiderCookie = await login(app, 'contact@saigonpremiumauto.vn');

    const listing = await prisma.carListing.findFirst({
      where: { seller: { email: 'sales@hoangnamauto.vn' }, status: 'AVAILABLE' },
      select: { id: true },
    });
    if (!listing) throw new Error('W2 e2e requires an AVAILABLE listing from the verified dealer.');
    listingId = listing.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates (idempotently) a participant thread and lists messages', async () => {
    const created = await request(app.getHttpServer())
      .post(`${API}/chat/threads`)
      .set('Cookie', buyerCookie)
      .send({ listingId });
    expect(created.status).toBe(201);
    threadId = created.body.data.id;

    const again = await request(app.getHttpServer())
      .post(`${API}/chat/threads`)
      .set('Cookie', buyerCookie)
      .send({ listingId });
    expect(again.status).toBe(201);
    expect(again.body.data.id).toBe(threadId);

    const messages = await request(app.getHttpServer())
      .get(`${API}/chat/threads/${threadId}/messages`)
      .set('Cookie', sellerCookie);
    expect(messages.status).toBe(200);
    expect(Array.isArray(messages.body.data)).toBe(true);
  });

  it('denies a non-participant seller from reading the thread', async () => {
    const response = await request(app.getHttpServer())
      .get(`${API}/chat/threads/${threadId}/messages`)
      .set('Cookie', outsiderCookie);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN_PARTICIPANT');
  });

  it('requires authentication to open a thread', async () => {
    const response = await request(app.getHttpServer())
      .post(`${API}/chat/threads`)
      .send({ listingId });
    expect(response.status).toBe(401);
  });
});
