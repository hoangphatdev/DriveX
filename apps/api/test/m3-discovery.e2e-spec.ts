import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';

interface CookieJar {
  access?: string;
}

function extractCookies(response: {
  headers: Record<string, string | string[] | undefined>;
}): CookieJar {
  const raw = response.headers['set-cookie'];
  const cookies = (Array.isArray(raw) ? raw : raw ? [raw] : []) as string[];
  const jar: CookieJar = {};
  for (const cookie of cookies) {
    const pair = cookie.split(';')[0] ?? '';
    if (pair.startsWith('access_token=')) {
      jar.access = pair;
    }
  }
  return jar;
}

describe('M3 Discovery, Estimator & Wishlist (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let buyerCookies: CookieJar;
  let sellerCookies: CookieJar;
  let availableListingId: string;
  let reservedListingId: string;
  let soldListingId: string;
  let draftListingId: string;
  let provinceId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    const buyerLogin = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'tuan.nguyen@drivex.vn', password: 'DriveX@12345' });
    buyerCookies = extractCookies(buyerLogin);

    const sellerLogin = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'contact@saigonpremiumauto.vn', password: 'DriveX@12345' });
    sellerCookies = extractCookies(sellerLogin);

    const [available, reserved, sold, draft, province] = await Promise.all([
      prisma.carListing.findFirstOrThrow({ where: { status: 'AVAILABLE' }, select: { id: true } }),
      prisma.carListing.findFirstOrThrow({ where: { status: 'RESERVED' }, select: { id: true } }),
      prisma.carListing.findFirstOrThrow({ where: { status: 'SOLD' }, select: { id: true } }),
      prisma.carListing.findFirst({ where: { status: 'DRAFT' }, select: { id: true } }),
      prisma.province.findFirstOrThrow({ where: { isActive: true }, select: { id: true } }),
    ]);

    availableListingId = available.id;
    reservedListingId = reserved.id;
    soldListingId = sold.id;
    draftListingId = draft?.id ?? '';
    provinceId = province.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /listings excludes SOLD/DRAFT/PENDING_APPROVAL/REJECTED (BR-01) and supports unaccented keyword', async () => {
    const res = await request(app.getHttpServer())
      .get(`${API}/listings?limit=50`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    for (const item of res.body.data as Array<{ status: string }>) {
      expect(['AVAILABLE', 'RESERVED']).toContain(item.status);
    }

    const keywordRes = await request(app.getHttpServer())
      .get(`${API}/listings?keyword=Mazda`)
      .expect(200);
    expect(keywordRes.body.data.length).toBeGreaterThan(0);
  });

  it('GET /listings/:id returns canBook=true only for AVAILABLE, SOLD banner data, and 403 on private draft', async () => {
    const availRes = await request(app.getHttpServer())
      .get(`${API}/listings/${availableListingId}`)
      .expect(200);
    expect(availRes.body.data.canBook).toBe(true);
    expect(availRes.body.data.isSold).toBe(false);

    const reservedRes = await request(app.getHttpServer())
      .get(`${API}/listings/${reservedListingId}`)
      .expect(200);
    expect(reservedRes.body.data.canBook).toBe(false);

    const soldRes = await request(app.getHttpServer())
      .get(`${API}/listings/${soldListingId}`)
      .expect(200);
    expect(soldRes.body.data.isSold).toBe(true);
    expect(soldRes.body.data.canBook).toBe(false);

    if (draftListingId) {
      await request(app.getHttpServer())
        .get(`${API}/listings/${draftListingId}`)
        .expect(403);
    }
  });

  it('GET /listings/:id/on-road-cost computes server-side VND fees (BR-06)', async () => {
    const res = await request(app.getHttpServer())
      .get(`${API}/listings/${availableListingId}/on-road-cost?provinceId=${provinceId}`)
      .expect(200);

    expect(res.body.data.listingId).toBe(availableListingId);
    expect(res.body.data.transferTaxRate).toBe(0.02);
    expect(typeof res.body.data.totalOnRoadCost).toBe('number');
    expect(res.body.data.totalOnRoadCost).toBeGreaterThan(res.body.data.askingPrice);
    expect(res.body.data.disclaimer).toBeTruthy();

    await request(app.getHttpServer())
      .get(`${API}/listings/${availableListingId}/on-road-cost?provinceId=not-a-uuid`)
      .expect(400);
  });

  it('Wishlist enforces BUYER role, AVAILABLE/RESERVED only, and idempotent add/remove (BR-11)', async () => {
    await request(app.getHttpServer())
      .post(`${API}/wishlist`)
      .set('Cookie', sellerCookies.access ?? '')
      .send({ listingId: availableListingId })
      .expect(403);

    await request(app.getHttpServer())
      .post(`${API}/wishlist`)
      .set('Cookie', buyerCookies.access ?? '')
      .send({ listingId: soldListingId })
      .expect(409);

    const add1 = await request(app.getHttpServer())
      .post(`${API}/wishlist`)
      .set('Cookie', buyerCookies.access ?? '')
      .send({ listingId: availableListingId })
      .expect(200);
    expect(add1.body.data.isWishlisted).toBe(true);

    const add2 = await request(app.getHttpServer())
      .post(`${API}/wishlist`)
      .set('Cookie', buyerCookies.access ?? '')
      .send({ listingId: availableListingId })
      .expect(200);
    expect(add2.body.data.isWishlisted).toBe(true);

    const listRes = await request(app.getHttpServer())
      .get(`${API}/wishlist`)
      .set('Cookie', buyerCookies.access ?? '')
      .expect(200);
    expect(
      (listRes.body.data as Array<{ id: string }>).some((item) => item.id === availableListingId),
    ).toBe(true);

    const delRes = await request(app.getHttpServer())
      .delete(`${API}/wishlist/${availableListingId}`)
      .set('Cookie', buyerCookies.access ?? '')
      .expect(200);
    expect(delRes.body.data.isWishlisted).toBe(false);
  });
});
