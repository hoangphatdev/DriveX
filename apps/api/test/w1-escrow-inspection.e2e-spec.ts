import { randomUUID, createHmac } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';

function extractAccess(response: {
  headers: Record<string, string | string[] | undefined>;
}): string | undefined {
  const raw = response.headers['set-cookie'];
  const cookies = (Array.isArray(raw) ? raw : raw ? [raw] : []) as string[];
  return cookies
    .map((cookie) => cookie.split(';')[0] ?? '')
    .find((value) => value.startsWith('access_token='));
}

async function login(app: NestExpressApplication, email: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post(`${API}/auth/login`)
    .send({ email, password: 'DriveX@12345' });
  const cookie = extractAccess(response);
  if (!cookie) throw new Error(`login failed for ${email}`);
  return cookie;
}

function sign(body: unknown): string {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET ?? 'sandbox-webhook-secret';
  return createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
}

describe('W1 KYC + escrow + inspection endpoints #66-#83 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let buyerCookie: string;
  let adminCookie: string;
  let verifiedListingId: string;
  let pendingListingId: string;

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
    adminCookie = await login(app, 'admin@drivex.vn');

    const verified = await prisma.user.findUnique({ where: { email: 'sales@hoangnamauto.vn' } });
    const pending = await prisma.user.findUnique({
      where: { email: 'contact@saigonpremiumauto.vn' },
    });
    const pick = async (sellerId: string) =>
      prisma.carListing.findFirst({
        where: {
          sellerId,
          status: 'AVAILABLE',
          deposits: { none: { status: 'HELD' } },
        },
        select: { id: true },
      });
    const v = verified ? await pick(verified.id) : null;
    const p = pending ? await pick(pending.id) : null;
    if (!v || !p) throw new Error('W1 e2e requires AVAILABLE listings for verified + pending dealers.');
    verifiedListingId = v.id;
    pendingListingId = p.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('holds a deposit, completes inspection, releases escrow, and replays safely', async () => {
    const idempotencyKey = randomUUID();
    const created = await request(app.getHttpServer())
      .post(`${API}/listings/${verifiedListingId}/deposits`)
      .set('Cookie', buyerCookie)
      .send({ paymentToken: 'sandbox-token-w1', idempotencyKey });
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe('HELD');
    expect(created.body.data.depositAmount).toBeGreaterThan(0);
    const depositId = created.body.data.id as string;

    const retry = await request(app.getHttpServer())
      .post(`${API}/listings/${verifiedListingId}/deposits`)
      .set('Cookie', buyerCookie)
      .send({ paymentToken: 'sandbox-token-w1', idempotencyKey });
    expect(retry.status).toBe(201);
    expect(retry.body.data.id).toBe(depositId);

    const blocked = await request(app.getHttpServer())
      .post(`${API}/deposits/${depositId}/release`)
      .set('Cookie', adminCookie);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('ESCROW_RELEASE_BLOCKED');

    const booked = await request(app.getHttpServer())
      .post(`${API}/listings/${verifiedListingId}/inspections`)
      .set('Cookie', buyerCookie)
      .send({ depositId, scheduledAt: new Date(Date.now() + 86_400_000).toISOString() });
    expect(booked.status).toBe(201);
    const inspectionId = booked.body.data.id as string;

    const result = await request(app.getHttpServer())
      .post(`${API}/inspections/${inspectionId}/result`)
      .set('Cookie', adminCookie)
      .send({ overallResult: 'PASS', accidentFound: false, floodFound: false, odoVerified: true, findings: 'Clean' });
    expect(result.status).toBe(200);
    expect(result.body.data.status).toBe('COMPLETED');

    const released = await request(app.getHttpServer())
      .post(`${API}/deposits/${depositId}/release`)
      .set('Cookie', adminCookie);
    expect(released.status).toBe(200);
    expect(released.body.data.status).toBe('RELEASED');

    const replay = await request(app.getHttpServer())
      .post(`${API}/deposits/${depositId}/release`)
      .set('Cookie', adminCookie);
    expect(replay.status).toBe(409);
    expect(replay.body.error.code).toBe('DEPOSIT_ALREADY_DECIDED');
  });

  it('blocks deposits for a dealer whose KYC is still PENDING', async () => {
    const response = await request(app.getHttpServer())
      .post(`${API}/listings/${pendingListingId}/deposits`)
      .set('Cookie', buyerCookie)
      .send({ paymentToken: 'sandbox-token-w1', idempotencyKey: randomUUID() });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('KYC_REQUIRED');
  });

  it('processes a signed webhook exactly once', async () => {
    const buyer = await prisma.user.findUnique({ where: { email: 'tuan.nguyen@drivex.vn' } });
    const seller = await prisma.user.findUnique({ where: { email: 'sales@hoangnamauto.vn' } });
    const listing = await prisma.carListing.findFirst({
      where: { sellerId: seller?.id ?? '', status: 'AVAILABLE', deposits: { none: { status: 'HELD' } } },
      select: { id: true },
    });
    if (!buyer || !listing) throw new Error('webhook fixture unavailable');

    const held = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/deposits`)
      .set('Cookie', buyerCookie)
      .send({ paymentToken: 'sandbox-token-webhook', idempotencyKey: randomUUID() });
    expect(held.status).toBe(201);

    const body = {
      gatewayEventId: `evt_${randomUUID()}`,
      depositId: held.body.data.id as string,
      eventType: 'REFUND',
      reason: 'Buyer cancelled after sandbox review',
    };
    const first = await request(app.getHttpServer())
      .post(`${API}/payments/webhook`)
      .set('x-sandbox-signature', sign(body))
      .send(body);
    expect(first.status).toBe(200);
    expect(first.body.data.processed).toBe(true);

    const second = await request(app.getHttpServer())
      .post(`${API}/payments/webhook`)
      .set('x-sandbox-signature', sign(body))
      .send(body);
    expect(second.status).toBe(200);
    expect(second.body.data.duplicate).toBe(true);
  });

  it('requires auth for deposit creation and exposes KYC queue to admins only', async () => {
    const unauth = await request(app.getHttpServer())
      .post(`${API}/listings/${verifiedListingId}/deposits`)
      .send({ paymentToken: 'x', idempotencyKey: randomUUID() });
    expect(unauth.status).toBe(401);

    const buyerQueue = await request(app.getHttpServer())
      .get(`${API}/admin/kyc?status=PENDING`)
      .set('Cookie', buyerCookie);
    expect(buyerQueue.status).toBe(403);

    const adminQueue = await request(app.getHttpServer())
      .get(`${API}/admin/kyc?status=PENDING`)
      .set('Cookie', adminCookie);
    expect(adminQueue.status).toBe(200);
  });
});
