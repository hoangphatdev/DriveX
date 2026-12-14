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
  const pair = cookies
    .map((cookie) => cookie.split(';')[0] ?? '')
    .find((value) => value.startsWith('access_token='));
  return { access: pair };
}

async function login(
  app: NestExpressApplication,
  email: string,
  password = 'DriveX@12345',
): Promise<CookieJar> {
  const response = await request(app.getHttpServer())
    .post(`${API}/auth/login`)
    .send({ email, password });
  return extractCookies(response);
}

describe('V3 Price-drop alerts endpoints #62–#64 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let buyerJar: CookieJar;
  let sellerJar: CookieJar;
  let adminJar: CookieJar;
  let listingId: string;
  let sellerEmail: string;
  let originalPrice: bigint;
  let newPrice: bigint;
  let createdAlertId: string | null = null;
  let createdWishlist = false;
  let buyerId: string;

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
    buyerJar = await login(app, 'tuan.nguyen@drivex.vn');
    adminJar = await login(app, 'admin@drivex.vn');

    const buyer = await prisma.user.findUnique({ where: { email: 'tuan.nguyen@drivex.vn' } });
    const listing = await prisma.carListing.findFirst({
      where: { status: 'AVAILABLE' },
      include: { seller: true },
    });
    if (!buyer || !listing || !buyerJar.access || !adminJar.access) {
      throw new Error('V3 e2e requires an AVAILABLE listing and demo accounts.');
    }

    buyerId = buyer.id;
    listingId = listing.id;
    const existingWishlist = await prisma.wishlist.findUnique({
      where: { buyerId_listingId: { buyerId: buyer.id, listingId: listing.id } },
    });
    if (!existingWishlist) {
      await prisma.wishlist.create({ data: { buyerId: buyer.id, listingId: listing.id } });
      createdWishlist = true;
    }
    sellerEmail = listing.seller.email;
    originalPrice = listing.askingPrice;
    newPrice = originalPrice - 50_000_000n;
    sellerJar = await login(app, sellerEmail);
    if (!sellerJar.access) throw new Error('Seller login failed.');
  });

  afterAll(async () => {
    if (listingId) {
      await prisma.carListing.update({
        where: { id: listingId },
        data: {
          askingPrice: originalPrice,
          status: 'AVAILABLE',
          previousAskingPrice: null,
        },
      });
    }
    if (createdAlertId) {
      await prisma.priceDropAlert.deleteMany({ where: { id: createdAlertId } });
    }
    if (createdWishlist) {
      await prisma.wishlist.deleteMany({ where: { buyerId, listingId } });
    }
    await app.close();
  });

  it('creates an alert only after Admin approves a price decrease, then reads it', async () => {
    const baseline = await request(app.getHttpServer())
      .get(`${API}/notifications/unread-count`)
      .set('Cookie', buyerJar.access!);
    const baselineCount = baseline.body.data.count as number;

    const edited = await request(app.getHttpServer())
      .patch(`${API}/listings/${listingId}`)
      .set('Cookie', sellerJar.access!)
      .send({ askingPrice: Number(newPrice) });
    expect(edited.status).toBe(200);
    expect(edited.body.data.status).toBe('PENDING_APPROVAL');

    const approvedAt = Date.now();
    const approved = await request(app.getHttpServer())
      .post(`${API}/admin/listings/${listingId}/approve`)
      .set('Cookie', adminJar.access!);
    expect(approved.status).toBe(200);

    const list = await request(app.getHttpServer())
      .get(`${API}/notifications/price-drops`)
      .set('Cookie', buyerJar.access!);
    expect(list.status).toBe(200);
    const alert = (list.body.data.items as Array<Record<string, unknown>>).find(
      (item) => item.listingId === listingId && item.newPrice === Number(newPrice),
    );
    expect(alert).toBeDefined();
    expect(alert?.oldPrice).toBe(Number(originalPrice));
    expect(alert?.status).toBe('UNREAD');
    const alertLatencyMs = Date.now() - approvedAt;
    console.log(`price-drop alert visible in ${alertLatencyMs}ms (NFR-08 target <= 60000ms)`);
    expect(alertLatencyMs).toBeLessThanOrEqual(60_000);
    expect(list.body.data.unreadCount).toBeGreaterThan(baselineCount);
    createdAlertId = alert?.id as string;

    const afterApprove = await request(app.getHttpServer())
      .get(`${API}/notifications/unread-count`)
      .set('Cookie', buyerJar.access!);
    expect(afterApprove.body.data.count).toBeGreaterThan(baselineCount);

    const sellerAccess = await request(app.getHttpServer())
      .get(`${API}/notifications/price-drops`)
      .set('Cookie', sellerJar.access!);
    expect(sellerAccess.status).toBe(403);

    const read = await request(app.getHttpServer())
      .post(`${API}/notifications/price-drops/${createdAlertId}/read`)
      .set('Cookie', buyerJar.access!);
    expect(read.status).toBe(200);
    expect(read.body.data.status).toBe('READ');

    const replay = await request(app.getHttpServer())
      .post(`${API}/notifications/price-drops/${createdAlertId}/read`)
      .set('Cookie', buyerJar.access!);
    expect(replay.status).toBe(200);
    expect(replay.body.data.id).toBe(createdAlertId);

    const afterRead = await request(app.getHttpServer())
      .get(`${API}/notifications/unread-count`)
      .set('Cookie', buyerJar.access!);
    expect(afterRead.body.data.count).toBe(baselineCount);
  });

  it('rejects unauthenticated notification access', async () => {
    const response = await request(app.getHttpServer()).get(`${API}/notifications/price-drops`);
    expect(response.status).toBe(401);
  });
});
