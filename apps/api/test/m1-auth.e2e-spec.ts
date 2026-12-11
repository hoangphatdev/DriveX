import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';
const EMAIL_PREFIX = 'm1.e2e.';

interface CookieJar {
  access?: string;
  refresh?: string;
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
    if (pair.startsWith('refresh_token=')) {
      jar.refresh = pair;
    }
  }

  return jar;
}

function cookieHeader(jar: CookieJar): string {
  return [jar.access, jar.refresh].filter(Boolean).join('; ');
}

describe('M1 identity, profile & storefront (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let sequence = 0;

  function nextCredentials(): { email: string; phone: string } {
    sequence += 1;
    return {
      email: `${EMAIL_PREFIX}${Date.now()}.${sequence}@drivex.vn`,
      phone: `09${String(Date.now() + sequence).slice(-8)}`,
    };
  }

  async function registerBuyer(): Promise<{
    email: string;
    phone: string;
    id: string;
    cookies: CookieJar;
  }> {
    const credentials = nextCredentials();
    const response = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'E2E Buyer',
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role: 'BUYER',
      })
      .expect(201);

    return {
      ...credentials,
      id: response.body.data.user.id,
      cookies: extractCookies(response),
    };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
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
    await prisma.user.deleteMany({ where: { email: { startsWith: EMAIL_PREFIX } } });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { email: { startsWith: EMAIL_PREFIX } } });
    }
    await app.close();
  });

  it('registers a buyer and sets HttpOnly access + refresh cookies', async () => {
    const credentials = nextCredentials();
    const response = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'E2E Buyer',
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role: 'BUYER',
      })
      .expect(201);

    expect(response.body).toMatchObject({
      success: true,
      data: { user: { email: credentials.email, role: 'BUYER' } },
    });
    expect(response.body.data.user).not.toHaveProperty('passwordHash');

    const raw = response.headers['set-cookie'] as unknown as string[];
    expect(raw.some((cookie) => cookie.startsWith('access_token='))).toBe(true);
    expect(raw.some((cookie) => cookie.startsWith('refresh_token='))).toBe(true);
    expect(raw.every((cookie) => cookie.includes('HttpOnly'))).toBe(true);
    expect(raw.every((cookie) => cookie.includes('SameSite=Lax'))).toBe(true);
  });

  it('rejects duplicate email and duplicate phone with documented codes', async () => {
    const credentials = nextCredentials();
    const payload = {
      fullName: 'Duplicate Test',
      email: credentials.email,
      phone: credentials.phone,
      password: 'DriveX@12345',
      role: 'BUYER',
    };

    await request(app.getHttpServer()).post(`${API}/auth/register`).send(payload).expect(201);

    const sameEmail = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({ ...payload, phone: nextCredentials().phone })
      .expect(409);
    expect(sameEmail.body.error.code).toBe('EMAIL_ALREADY_EXISTS');

    const samePhone = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({ ...payload, email: nextCredentials().email })
      .expect(409);
    expect(samePhone.body.error.code).toBe('PHONE_ALREADY_EXISTS');
  });

  it('rejects dealership registration without showroom details and ADMIN self-registration', async () => {
    const credentials = nextCredentials();

    const missingShowroom = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'Dealer Without Showroom',
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role: 'DEALER',
      })
      .expect(400);
    expect(missingShowroom.body.error.code).toBe('VALIDATION_ERROR');

    const adminAttempt = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'Wannabe Admin',
        email: nextCredentials().email,
        phone: nextCredentials().phone,
        password: 'DriveX@12345',
        role: 'ADMIN',
      })
      .expect(400);
    expect(adminAttempt.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('creates a dealership profile and exposes the public storefront', async () => {
    const credentials = nextCredentials();
    const register = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'E2E Dealer',
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role: 'DEALER',
        seller: {
          sellerType: 'DEALERSHIP',
          showroomName: 'E2E Motor Showroom',
          showroomAddress: '1 E2E Street, Hanoi',
          bio: 'E2E dealership bio.',
        },
      })
      .expect(201);

    const sellerId = register.body.data.user.id as string;
    const jar = extractCookies(register);

    const me = await request(app.getHttpServer())
      .get(`${API}/me`)
      .set('Cookie', cookieHeader(jar))
      .expect(200);

    expect(me.body.data.sellerProfile).toMatchObject({
      sellerType: 'DEALERSHIP',
      showroomName: 'E2E Motor Showroom',
      showroomAddress: '1 E2E Street, Hanoi',
    });
    expect(me.body.data.sellerProfile.storefrontSlug).toContain('e2e-motor-showroom');

    const storefront = await request(app.getHttpServer())
      .get(`${API}/sellers/${sellerId}`)
      .expect(200);

    expect(storefront.body.data).toMatchObject({
      id: sellerId,
      name: 'E2E Motor Showroom',
      sellerType: 'DEALERSHIP',
      activeListingCount: 0,
    });
  });

  it('requires authentication for /me and rejects invalid credentials', async () => {
    const unauthorized = await request(app.getHttpServer()).get(`${API}/me`).expect(401);
    expect(unauthorized.body.error.code).toBe('UNAUTHENTICATED');

    const buyer = await registerBuyer();

    const invalid = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: buyer.email, password: 'WrongPassword1' })
      .expect(401);
    expect(invalid.body.error.code).toBe('INVALID_CREDENTIALS');

    const valid = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: buyer.email, password: 'DriveX@12345' })
      .expect(200);
    expect(valid.body.data.user.email).toBe(buyer.email);
  });

  it('updates own profile, blocks role changes and duplicate phones', async () => {
    const first = await registerBuyer();
    const second = await registerBuyer();

    const updated = await request(app.getHttpServer())
      .patch(`${API}/me`)
      .set('Cookie', cookieHeader(first.cookies))
      .send({ fullName: 'Updated E2E Buyer', phone: nextCredentials().phone })
      .expect(200);
    expect(updated.body.data.fullName).toBe('Updated E2E Buyer');

    const roleChange = await request(app.getHttpServer())
      .patch(`${API}/me`)
      .set('Cookie', cookieHeader(first.cookies))
      .send({ role: 'ADMIN' })
      .expect(400);
    expect(roleChange.body.error.code).toBe('VALIDATION_ERROR');

    const duplicatePhone = await request(app.getHttpServer())
      .patch(`${API}/me`)
      .set('Cookie', cookieHeader(first.cookies))
      .send({ phone: second.phone })
      .expect(409);
    expect(duplicatePhone.body.error.code).toBe('PHONE_ALREADY_EXISTS');
  });

  it('changes password only with the correct current password', async () => {
    const buyer = await registerBuyer();

    const wrong = await request(app.getHttpServer())
      .patch(`${API}/me/password`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .send({ currentPassword: 'NotMyPassword1', newPassword: 'NewDriveX@12345' })
      .expect(401);
    expect(wrong.body.error.code).toBe('INVALID_CURRENT_PASSWORD');

    await request(app.getHttpServer())
      .patch(`${API}/me/password`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .send({ currentPassword: 'DriveX@12345', newPassword: 'NewDriveX@12345' })
      .expect(200);

    await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: buyer.email, password: 'DriveX@12345' })
      .expect(401);

    await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: buyer.email, password: 'NewDriveX@12345' })
      .expect(200);
  });

  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const buyer = await registerBuyer();

    const rotated = await request(app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', buyer.cookies.refresh ?? '')
      .expect(200);

    const rotatedCookies = extractCookies(rotated);
    expect(rotatedCookies.refresh).toBeDefined();
    expect(rotatedCookies.refresh).not.toBe(buyer.cookies.refresh);

    const reuse = await request(app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', buyer.cookies.refresh ?? '')
      .expect(401);
    expect(reuse.body.error.code).toBe('REFRESH_TOKEN_REUSED');

    const revokedFamily = await request(app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', rotatedCookies.refresh ?? '')
      .expect(401);
    expect(revokedFamily.body.error.code).toBe('REFRESH_TOKEN_REUSED');
  });

  it('logs out and revokes the refresh token', async () => {
    const buyer = await registerBuyer();

    const logout = await request(app.getHttpServer())
      .post(`${API}/auth/logout`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .expect(200);
    expect(logout.body.data.loggedOut).toBe(true);

    await request(app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .set('Cookie', buyer.cookies.refresh ?? '')
      .expect(401);
  });

  it('returns only public statuses in the seeded storefront', async () => {
    const seller = await prisma.user.findUnique({
      where: { email: 'contact@saigonpremiumauto.vn' },
      select: { id: true },
    });
    expect(seller).not.toBeNull();

    const storefront = await request(app.getHttpServer())
      .get(`${API}/sellers/${seller!.id}`)
      .expect(200);

    expect(storefront.body.data).toMatchObject({
      name: 'Saigon Premium Auto',
      sellerType: 'DEALERSHIP',
      province: { name: 'TP. Hồ Chí Minh' },
    });
    expect(storefront.body.data.activeListingCount).toBeGreaterThan(0);

    const listings = await request(app.getHttpServer())
      .get(`${API}/sellers/${seller!.id}/listings?page=1&limit=50`)
      .expect(200);

    expect(listings.body.meta).toMatchObject({ page: 1, limit: 50 });
    expect(listings.body.meta.total).toBe(storefront.body.data.activeListingCount);
    expect(listings.body.data.length).toBeGreaterThan(0);

    for (const listing of listings.body.data) {
      expect(['AVAILABLE', 'RESERVED']).toContain(listing.status);
      expect(listing.seller.id).toBe(seller!.id);
      expect(typeof listing.askingPrice).toBe('number');
    }

    await request(app.getHttpServer())
      .get(`${API}/sellers/00000000-0000-4000-8000-000000000000`)
      .expect(404);
  });

  it('serves the public catalog endpoints', async () => {
    const makes = await request(app.getHttpServer()).get(`${API}/makes`).expect(200);
    expect(makes.body.data).toHaveLength(8);

    const toyota = makes.body.data.find((make: { name: string }) => make.name === 'Toyota');
    expect(toyota).toBeDefined();

    const models = await request(app.getHttpServer())
      .get(`${API}/makes/${toyota.id}/models`)
      .expect(200);
    expect(models.body.data.map((model: { name: string }) => model.name)).toEqual([
      'Camry',
      'Corolla Cross',
      'Vios',
    ]);

    const bodyTypes = await request(app.getHttpServer()).get(`${API}/body-types`).expect(200);
    expect(bodyTypes.body.data).toHaveLength(5);

    const provinces = await request(app.getHttpServer()).get(`${API}/provinces`).expect(200);
    expect(provinces.body.data).toHaveLength(63);

    const missingMake = await request(app.getHttpServer())
      .get(`${API}/makes/00000000-0000-4000-8000-000000000000/models`)
      .expect(404);
    expect(missingMake.body.error.code).toBe('MASTER_DATA_NOT_FOUND');
  });

  it('rejects pagination limits above the documented maximum', async () => {
    const seller = await prisma.user.findUnique({
      where: { email: 'contact@saigonpremiumauto.vn' },
      select: { id: true },
    });

    const response = await request(app.getHttpServer())
      .get(`${API}/sellers/${seller!.id}/listings?limit=51`)
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
