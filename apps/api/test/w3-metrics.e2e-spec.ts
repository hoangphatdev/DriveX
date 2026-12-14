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

describe('W3 Dealer funnel metrics #65 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let ownerCookie: string;
  let otherSellerCookie: string;
  let listingId: string;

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
    ownerCookie = await login(app, 'sales@hoangnamauto.vn');
    otherSellerCookie = await login(app, 'contact@saigonpremiumauto.vn');
    const listing = await prisma.carListing.findFirst({
      where: { seller: { email: 'sales@hoangnamauto.vn' }, status: 'AVAILABLE' },
      select: { id: true },
    });
    if (!listing) throw new Error('W3 metrics e2e requires an AVAILABLE listing from hoangnam.');
    listingId = listing.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns funnel counts to the owner and records a guest detail view', async () => {
    const before = await request(app.getHttpServer())
      .get(`${API}/seller/listings/${listingId}/metrics`)
      .set('Cookie', ownerCookie);
    expect(before.status).toBe(200);
    expect(before.body.data).toMatchObject({ listingId });
    expect(typeof before.body.data.views).toBe('number');
    const viewsBefore = before.body.data.views as number;

    const detail = await request(app.getHttpServer()).get(`${API}/listings/${listingId}`);
    expect(detail.status).toBe(200);

    const after = await request(app.getHttpServer())
      .get(`${API}/seller/listings/${listingId}/metrics`)
      .set('Cookie', ownerCookie);
    expect(after.body.data.views).toBe(viewsBefore + 1);
    expect(after.body.data).toHaveProperty('bookingConversion');
    expect(after.body.data).toHaveProperty('depositConversion');
  });

  it('hides metrics from a non-owner seller and guests', async () => {
    const other = await request(app.getHttpServer())
      .get(`${API}/seller/listings/${listingId}/metrics`)
      .set('Cookie', otherSellerCookie);
    expect(other.status).toBe(404);

    const guest = await request(app.getHttpServer()).get(`${API}/seller/listings/${listingId}/metrics`);
    expect(guest.status).toBe(401);
  });
});
