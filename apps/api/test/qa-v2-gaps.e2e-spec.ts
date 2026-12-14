import { randomUUID } from 'node:crypto';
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

describe('QA v2.0 gaps: escrow race, KYC flow, inspection negatives', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let buyerCookie: string;
  let adminCookie: string;
  let saigonCookie: string;
  let saigonId: string;
  let verifiedListingId: string;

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
    saigonCookie = await login(app, 'contact@saigonpremiumauto.vn');
    const saigon = await prisma.user.findUnique({ where: { email: 'contact@saigonpremiumauto.vn' } });
    const listing = await prisma.carListing.findFirst({
      where: { seller: { email: 'sales@hoangnamauto.vn' }, status: 'AVAILABLE', deposits: { none: { status: 'HELD' } } },
      select: { id: true },
    });
    if (!saigon || !listing) throw new Error('QA gap fixtures unavailable.');
    saigonId = saigon.id;
    verifiedListingId = listing.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('DEF-011: parallel holds for one buyer collapse to a single HELD deposit', async () => {
    const server = app.getHttpServer();
    const attempts = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(server)
          .post(`${API}/listings/${verifiedListingId}/deposits`)
          .set('Cookie', buyerCookie)
          .send({ paymentToken: 'qa-race-token', idempotencyKey: randomUUID() }),
      ),
    );
    const ids = new Set(attempts.map((r) => r.body.data?.id as string));
    expect(ids.size).toBe(1);
    expect(attempts.every((r) => r.status === 201)).toBe(true);

    const held = await prisma.escrowDeposit.count({
      where: { listingId: verifiedListingId, status: 'HELD' },
    });
    expect(held).toBe(1);
  });

  it('DEF-014: booking inspection on a missing deposit 404s; double result is rejected', async () => {
    const missing = await request(app.getHttpServer())
      .post(`${API}/listings/${verifiedListingId}/inspections`)
      .set('Cookie', buyerCookie)
      .send({ depositId: randomUUID(), scheduledAt: new Date(Date.now() + 86_400_000).toISOString() });
    expect(missing.status).toBe(404);

    const deposit = await prisma.escrowDeposit.findFirst({
      where: { listingId: verifiedListingId, status: 'HELD' },
    });
    expect(deposit).toBeTruthy();
    const booked = await request(app.getHttpServer())
      .post(`${API}/listings/${verifiedListingId}/inspections`)
      .set('Cookie', buyerCookie)
      .send({ depositId: deposit!.id, scheduledAt: new Date(Date.now() + 86_400_000).toISOString() });
    expect(booked.status).toBe(201);
    const inspectionId = booked.body.data.id as string;

    const first = await request(app.getHttpServer())
      .post(`${API}/inspections/${inspectionId}/result`)
      .set('Cookie', adminCookie)
      .send({ overallResult: 'PASS', accidentFound: false, floodFound: false, odoVerified: true });
    expect(first.status).toBe(200);

    const second = await request(app.getHttpServer())
      .post(`${API}/inspections/${inspectionId}/result`)
      .set('Cookie', adminCookie)
      .send({ overallResult: 'FAIL', accidentFound: true, floodFound: false, odoVerified: false });
    expect(second.status).toBe(409);
  });

  it('DEF-012: KYC reject needs a reason; resubmit and approve unlock deposits', async () => {
    const noReason = await request(app.getHttpServer())
      .post(`${API}/admin/kyc/${saigonId}/decision`)
      .set('Cookie', adminCookie)
      .send({ decision: 'REJECTED' });
    expect(noReason.status).toBe(400);
    expect(noReason.body.error.code).toBe('REASON_REQUIRED');

    const rejected = await request(app.getHttpServer())
      .post(`${API}/admin/kyc/${saigonId}/decision`)
      .set('Cookie', adminCookie)
      .send({ decision: 'REJECTED', reason: 'QA gap drill — blurry licence scan' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.kycStatus).toBe('REJECTED');

    const resubmitted = await request(app.getHttpServer())
      .post(`${API}/seller/kyc/submit`)
      .set('Cookie', saigonCookie);
    expect(resubmitted.status).toBe(200);
    expect(resubmitted.body.data.kycStatus).toBe('PENDING');

    const approved = await request(app.getHttpServer())
      .post(`${API}/admin/kyc/${saigonId}/decision`)
      .set('Cookie', adminCookie)
      .send({ decision: 'VERIFIED' });
    expect(approved.status).toBe(200);
    expect(approved.body.data.kycStatus).toBe('VERIFIED');

    const kyc = await request(app.getHttpServer())
      .get(`${API}/seller/kyc`)
      .set('Cookie', saigonCookie);
    expect(kyc.body.data.kycStatus).toBe('VERIFIED');
  });
});
