import { unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';
const EMAIL_PREFIX = 'm4qa.e2e.';
const MASTER_PREFIX = 'QA M4';
const TEST_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==',
  'base64',
);

interface CookieJar {
  access?: string;
  refresh?: string;
}

interface TestUser {
  id: string;
  email: string;
  phone: string;
  cookies: CookieJar;
}

interface CatalogIds {
  makeId: string;
  modelId: string;
  bodyTypeId: string;
  provinceId: string;
}

function extractCookies(response: {
  headers: Record<string, string | string[] | undefined>;
}): CookieJar {
  const raw = response.headers['set-cookie'];
  const cookies = (Array.isArray(raw) ? raw : raw ? [raw] : []) as string[];
  const jar: CookieJar = {};

  for (const cookie of cookies) {
    const pair = cookie.split(';')[0] ?? '';
    if (pair.startsWith('access_token=')) jar.access = pair;
    if (pair.startsWith('refresh_token=')) jar.refresh = pair;
  }

  return jar;
}

function cookieHeader(jar: CookieJar): string {
  return [jar.access, jar.refresh].filter(Boolean).join('; ');
}

describe('M4 bookings, admin & concurrency (QA Phase 3 e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let catalog: CatalogIds;
  let adminCookies: CookieJar;
  let adminId = '';
  let sequence = 0;

  function nextCredentials(): { email: string; phone: string } {
    sequence += 1;
    const suffix = `${Date.now()}${sequence}`.slice(-8);
    return {
      email: `${EMAIL_PREFIX}${Date.now()}.${sequence}@drivex.vn`,
      phone: `09${suffix}`,
    };
  }

  function futureDate(daysAhead = 7): string {
    return new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10);
  }

  function pastDate(): string {
    return new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
  }

  async function register(
    role: 'BUYER' | 'DEALER' | 'INDIVIDUAL_SELLER',
  ): Promise<TestUser> {
    const credentials = nextCredentials();
    const seller =
      role === 'DEALER'
        ? {
            sellerType: 'DEALERSHIP',
            showroomName: `M4 QA Motors ${sequence}`,
            showroomAddress: '1 QA Avenue, Hanoi',
          }
        : role === 'INDIVIDUAL_SELLER'
          ? { sellerType: 'INDIVIDUAL' }
          : undefined;

    const response = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: `M4 QA ${role}`,
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role,
        ...(seller ? { seller } : {}),
      })
      .expect(201);

    return {
      ...credentials,
      id: response.body.data.user.id as string,
      cookies: extractCookies(response),
    };
  }

  async function uploadImages(seller: TestUser, count = 3): Promise<Array<{ mediaId: string }>> {
    let call = request(app.getHttpServer())
      .post(`${API}/media/images`)
      .set('Cookie', cookieHeader(seller.cookies));

    for (let index = 0; index < count; index += 1) {
      call = call.attach('images', TEST_PNG, {
        filename: `m4-${index}.png`,
        contentType: 'image/png',
      });
    }

    const response = await call.expect(201);
    return response.body.data as Array<{ mediaId: string }>;
  }

  async function createListing(
    seller: TestUser,
    mode: 'DRAFT' | 'SUBMIT' = 'SUBMIT',
    overrides: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    const images = await uploadImages(seller, 3);
    const response = await request(app.getHttpServer())
      .post(`${API}/listings`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({
        title: `M4 QA Listing ${Date.now()}-${sequence}`,
        description: 'Phase 3 QA listing.',
        makeId: catalog.makeId,
        modelId: catalog.modelId,
        bodyTypeId: catalog.bodyTypeId,
        provinceId: catalog.provinceId,
        manufacturingYear: 2022,
        mileageOdo: 15_000,
        transmission: 'AT',
        fuelType: 'GASOLINE',
        exteriorColor: 'Silver',
        origin: 'CKD Vietnam',
        askingPrice: 500_000_000,
        legalStatus: 'Private ownership, clean title, inspection valid.',
        images: images.map((image, index) => ({
          mediaId: image.mediaId,
          sortOrder: index,
          isPrimary: index === 0,
        })),
        mode,
        ...overrides,
      })
      .expect(201);

    return response.body.data as Record<string, unknown>;
  }

  async function setListingStatus(
    listingId: string,
    status: 'AVAILABLE' | 'RESERVED' | 'SOLD',
  ): Promise<void> {
    await prisma.carListing.update({
      where: { id: listingId },
      data: {
        status,
        approvedAt: status === 'AVAILABLE' ? new Date() : undefined,
        publishedAt: status === 'AVAILABLE' ? new Date() : undefined,
      },
    });
  }

  function appointmentPayload(buyer: TestUser, overrides: Record<string, unknown> = {}) {
    return {
      scheduledDate: futureDate(),
      timeSlot: 'SLOT_09_00_10_30',
      buyerName: 'M4 QA Buyer',
      buyerPhone: buyer.phone,
      note: 'Phase 3 inspection.',
      ...overrides,
    };
  }

  async function createAppointment(
    buyer: TestUser,
    listingId: string,
    overrides: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    const response = await request(app.getHttpServer())
      .post(`${API}/listings/${listingId}/appointments`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .send(appointmentPayload(buyer, overrides))
      .expect(201);
    return response.body.data as Record<string, unknown>;
  }

  async function cleanupTestData(): Promise<void> {
    if (!prisma) return;

    const users = await prisma.user.findMany({
      where: { email: { startsWith: EMAIL_PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);

    if (userIds.length > 0) {
      const listings = await prisma.carListing.findMany({
        where: { sellerId: { in: userIds } },
        select: { id: true },
      });
      const listingIds = listings.map((listing) => listing.id);

      await prisma.testDriveAppointment.deleteMany({
        where: {
          OR: [
            { sellerId: { in: userIds } },
            { buyerId: { in: userIds } },
            { listingId: { in: listingIds } },
          ],
        },
      });
      await prisma.wishlist.deleteMany({
        where: { OR: [{ buyerId: { in: userIds } }, { listingId: { in: listingIds } }] },
      });
      await prisma.carListing.deleteMany({ where: { sellerId: { in: userIds } } });

      const assets = await prisma.mediaAsset.findMany({
        where: { ownerId: { in: userIds } },
        select: { storageKey: true },
      });
      await Promise.all(
        assets.map((asset) =>
          unlink(
            resolve(process.cwd(), process.env.UPLOAD_DIR ?? './uploads', asset.storageKey),
          ).catch(() => undefined),
        ),
      );

      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    const orphanProvinces = await prisma.province.findMany({
      where: { code: { startsWith: 'QA4' } },
      select: { id: true },
    });
    if (orphanProvinces.length > 0) {
      await prisma.regionalFeeSchedule.deleteMany({
        where: { provinceId: { in: orphanProvinces.map((p) => p.id) } },
      });
      await prisma.province.deleteMany({ where: { id: { in: orphanProvinces.map((p) => p.id) } } });
    }
    await prisma.model.deleteMany({ where: { name: { startsWith: MASTER_PREFIX } } });
    await prisma.bodyType.deleteMany({ where: { name: { startsWith: MASTER_PREFIX } } });
    await prisma.make.deleteMany({ where: { name: { startsWith: MASTER_PREFIX } } });
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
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
    await cleanupTestData();

    const adminLogin = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'admin@drivex.vn', password: 'DriveX@12345' })
      .expect(200);
    adminCookies = extractCookies(adminLogin);
    adminId = adminLogin.body.data.user.id as string;

    const bootstrap = await request(app.getHttpServer())
      .get(`${API}/catalog/bootstrap`)
      .expect(200);
    const makes = bootstrap.body.data.makes as Array<{
      id: string;
      name: string;
      models: Array<{ id: string }>;
    }>;
    const toyota = makes.find((make) => make.name === 'Toyota');
    if (!toyota?.models[0]) throw new Error('Seed catalog missing Toyota models.');
    catalog = {
      makeId: toyota.id,
      modelId: toyota.models[0].id,
      bodyTypeId: (bootstrap.body.data.bodyTypes as Array<{ id: string }>)[0]!.id,
      provinceId: (bootstrap.body.data.provinces as Array<{ id: string }>)[0]!.id,
    };
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  it('enforces BR-07 booking guard, phone/date validation, and duplicate rule', async () => {
    const seller = await register('DEALER');
    const buyer = await register('BUYER');
    const available = await createListing(seller);
    await setListingStatus(available.id as string, 'AVAILABLE');
    const reserved = await createListing(seller);
    await setListingStatus(reserved.id as string, 'RESERVED');
    const sold = await createListing(seller);
    await setListingStatus(sold.id as string, 'SOLD');

    await request(app.getHttpServer())
      .post(`${API}/listings/${available.id}/appointments`)
      .send(appointmentPayload(buyer))
      .expect(401);

    const sellerAttempt = await request(app.getHttpServer())
      .post(`${API}/listings/${available.id}/appointments`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send(appointmentPayload(buyer))
      .expect(403);
    expect(sellerAttempt.body.error.code).toBe('FORBIDDEN_ROLE');

    for (const listingId of [reserved.id, sold.id]) {
      const blocked = await request(app.getHttpServer())
        .post(`${API}/listings/${listingId}/appointments`)
        .set('Cookie', cookieHeader(buyer.cookies))
        .send(appointmentPayload(buyer))
        .expect(409);
      expect(blocked.body.error.code).toBe('CAR_NOT_AVAILABLE');
    }

    const past = await request(app.getHttpServer())
      .post(`${API}/listings/${available.id}/appointments`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .send(appointmentPayload(buyer, { scheduledDate: pastDate() }))
      .expect(400);
    expect(past.body.error.code).toBe('PAST_DATE_NOT_ALLOWED');

    const badPhone = await request(app.getHttpServer())
      .post(`${API}/listings/${available.id}/appointments`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .send(appointmentPayload(buyer, { buyerPhone: '12345' }))
      .expect(400);
    expect(badPhone.body.error.code).toBe('INVALID_PHONE');

    const created = await createAppointment(buyer, available.id as string);
    expect(created).toMatchObject({ status: 'PENDING', listingId: available.id });

    const duplicate = await request(app.getHttpServer())
      .post(`${API}/listings/${available.id}/appointments`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .send(appointmentPayload(buyer, { timeSlot: 'SLOT_14_00_15_30' }))
      .expect(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_ACTIVE_BOOKING');

    const activeCount = await prisma.testDriveAppointment.count({
      where: {
        buyerId: buyer.id,
        listingId: available.id as string,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });
    expect(activeCount).toBe(1);
  });

  it('allows exactly one success under parallel duplicate bookings (BR-07 race)', async () => {
    const seller = await register('DEALER');
    const buyer = await register('BUYER');
    const listing = await createListing(seller);
    await setListingStatus(listing.id as string, 'AVAILABLE');

    const makeRequest = () =>
      request(app.getHttpServer())
        .post(`${API}/listings/${listing.id}/appointments`)
        .set('Cookie', cookieHeader(buyer.cookies))
        .send(appointmentPayload(buyer));

    const [first, second] = await Promise.all([makeRequest(), makeRequest()]);
    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 409]);

    const loser = first.status === 409 ? first : second;
    expect(loser.body.error.code).toBe('DUPLICATE_ACTIVE_BOOKING');

    const activeCount = await prisma.testDriveAppointment.count({
      where: {
        buyerId: buyer.id,
        listingId: listing.id as string,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });
    expect(activeCount).toBe(1);
  });

  it('covers buyer cancel and seller confirm/decline/complete with BR-05 reasons', async () => {
    const seller = await register('DEALER');
    const otherSeller = await register('DEALER');
    const buyer1 = await register('BUYER');
    const buyer2 = await register('BUYER');
    const buyer3 = await register('BUYER');
    const listing = await createListing(seller);
    await setListingStatus(listing.id as string, 'AVAILABLE');

    const appointmentA = await createAppointment(buyer1, listing.id as string);
    const appointmentB = await createAppointment(buyer2, listing.id as string);

    const buyerList = await request(app.getHttpServer())
      .get(`${API}/appointments?status=PENDING`)
      .set('Cookie', cookieHeader(buyer1.cookies))
      .expect(200);
    expect(
      (buyerList.body.data as Array<{ id: string }>).some((item) => item.id === appointmentA.id),
    ).toBe(true);

    await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentA.id}/cancel`)
      .set('Cookie', cookieHeader(buyer2.cookies))
      .expect(403);

    const cancelled = await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentA.id}/cancel`)
      .set('Cookie', cookieHeader(buyer1.cookies))
      .expect(200);
    expect(cancelled.body.data).toMatchObject({
      status: 'CANCELLED',
      cancellationReason: 'Cancelled by Buyer',
      cancelledBy: 'BUYER',
    });

    const sellerList = await request(app.getHttpServer())
      .get(`${API}/seller/appointments?status=PENDING`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    const sellerIds = (sellerList.body.data as Array<{ id: string }>).map((item) => item.id);
    expect(sellerIds).toContain(appointmentB.id);
    expect(sellerIds).not.toContain(appointmentA.id);

    await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentB.id}/confirm`)
      .set('Cookie', cookieHeader(otherSeller.cookies))
      .expect(403);

    for (const reason of [undefined, '   ']) {
      const blank = await request(app.getHttpServer())
        .post(`${API}/appointments/${appointmentB.id}/decline`)
        .set('Cookie', cookieHeader(seller.cookies))
        .send(reason === undefined ? {} : { reason })
        .expect(400);
      expect(blank.body.error.code).toBe('REASON_REQUIRED');
    }

    const declined = await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentB.id}/decline`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ reason: 'Vehicle is being prepared for another buyer.' })
      .expect(200);
    expect(declined.body.data).toMatchObject({
      status: 'DECLINED',
      declineReason: 'Vehicle is being prepared for another buyer.',
    });

    const appointmentC = await createAppointment(buyer3, listing.id as string);
    const confirmed = await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentC.id}/confirm`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(confirmed.body.data.status).toBe('CONFIRMED');
    expect(confirmed.body.data.confirmedAt).toBeTruthy();

    const completed = await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentC.id}/complete`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(completed.body.data.status).toBe('COMPLETED');

    const replay = await request(app.getHttpServer())
      .post(`${API}/appointments/${appointmentC.id}/complete`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(409);
    expect(replay.body.error.code).toBe('INVALID_APPOINTMENT_STATE');
  });

  it('cancels PENDING and CONFIRMED appointments atomically on sale (BR-08)', async () => {
    const seller = await register('DEALER');
    const buyer1 = await register('BUYER');
    const buyer2 = await register('BUYER');
    const listing = await createListing(seller);
    await setListingStatus(listing.id as string, 'AVAILABLE');

    const pending = await createAppointment(buyer1, listing.id as string);
    await request(app.getHttpServer())
      .post(`${API}/appointments/${pending.id}/confirm`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    const confirmedPending = await createAppointment(buyer2, listing.id as string);

    const sold = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/sold`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ confirm: true })
      .expect(200);
    expect(sold.body.data.status).toBe('SOLD');

    const rows = await prisma.testDriveAppointment.findMany({
      where: { listingId: listing.id as string },
      select: { id: true, status: true, cancellationReason: true, cancelledBy: true },
    });
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.id).sort()).toEqual(
      [pending.id, confirmedPending.id].sort(),
    );
    for (const row of rows) {
      expect(row).toMatchObject({
        status: 'CANCELLED',
        cancellationReason: 'Vehicle has been sold',
        cancelledBy: 'SYSTEM',
      });
    }
    expect(
      await prisma.testDriveAppointment.count({
        where: {
          listingId: listing.id as string,
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
      }),
    ).toBe(0);

    const lateBooking = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/appointments`)
      .set('Cookie', cookieHeader(buyer1.cookies))
      .send(appointmentPayload(buyer1))
      .expect(409);
    expect(lateBooking.body.error.code).toBe('CAR_NOT_AVAILABLE');
  });

  it('enforces admin RBAC and moderation rules BR-03/BR-05', async () => {
    const buyer = await register('BUYER');
    const dealer = await register('DEALER');
    const seller = await register('INDIVIDUAL_SELLER');

    await request(app.getHttpServer()).get(`${API}/admin/summary`).expect(401);
    const buyerSummary = await request(app.getHttpServer())
      .get(`${API}/admin/summary`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .expect(403);
    expect(buyerSummary.body.error.code).toBe('FORBIDDEN_ROLE');

    const summary = await request(app.getHttpServer())
      .get(`${API}/admin/summary`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    expect(summary.body.data).toMatchObject({ pendingApprovalCount: expect.any(Number) });

    // Two available + one pending; a third becomes available behind the scenes,
    // so approving the pending listing must hit the individual quota.
    const available1 = await createListing(seller);
    const available2 = await createListing(seller);
    await setListingStatus(available1.id as string, 'AVAILABLE');
    await setListingStatus(available2.id as string, 'AVAILABLE');
    const pending = await createListing(seller);
    const filler = await createListing(seller);
    await setListingStatus(filler.id as string, 'AVAILABLE');

    const quotaBlocked = await request(app.getHttpServer())
      .post(`${API}/admin/listings/${pending.id}/approve`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(409);
    expect(quotaBlocked.body.error.code).toBe('SELLER_QUOTA_EXCEEDED');

    await request(app.getHttpServer())
      .post(`${API}/listings/${filler.id}/sold`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ confirm: true })
      .expect(200);

    const approved = await request(app.getHttpServer())
      .post(`${API}/admin/listings/${pending.id}/approve`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    expect(approved.body.data).toMatchObject({ status: 'AVAILABLE' });
    expect(approved.body.data.approvedAt).toBeTruthy();

    const replayApprove = await request(app.getHttpServer())
      .post(`${API}/admin/listings/${pending.id}/approve`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(409);
    expect(replayApprove.body.error.code).toBe('INVALID_LISTING_STATE');

    const rejectTarget = await createListing(dealer);
    for (const reason of [undefined, '   ']) {
      const blank = await request(app.getHttpServer())
        .post(`${API}/admin/listings/${rejectTarget.id}/reject`)
        .set('Cookie', cookieHeader(adminCookies))
        .send(reason === undefined ? {} : { reason })
        .expect(400);
      expect(blank.body.error.code).toBe('REASON_REQUIRED');
    }

    const rejected = await request(app.getHttpServer())
      .post(`${API}/admin/listings/${rejectTarget.id}/reject`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ reason: 'Photos do not show the odometer.' })
      .expect(200);
    expect(rejected.body.data).toMatchObject({
      status: 'REJECTED',
      rejectionReason: 'Photos do not show the odometer.',
    });

    const sellerList = await request(app.getHttpServer())
      .get(`${API}/seller/listings?status=REJECTED`)
      .set('Cookie', cookieHeader(dealer.cookies))
      .expect(200);
    expect(sellerList.body.data[0]).toMatchObject({
      id: rejectTarget.id,
      rejectionReason: 'Photos do not show the odometer.',
    });

    const queue = await request(app.getHttpServer())
      .get(`${API}/admin/listings`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    for (const item of queue.body.data as Array<{ status: string }>) {
      expect(item.status).toBe('PENDING_APPROVAL');
    }

    const detail = await request(app.getHttpServer())
      .get(`${API}/admin/listings/${pending.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    expect(detail.body.data.id).toBe(pending.id);
    expect(Array.isArray(detail.body.data.images)).toBe(true);
  });

  it('approves exactly one listing under parallel BR-03 quota race', async () => {
    const seller = await register('INDIVIDUAL_SELLER');
    const first = await createListing(seller);
    const second = await createListing(seller);
    await setListingStatus(first.id as string, 'AVAILABLE');
    await setListingStatus(second.id as string, 'AVAILABLE');

    const pendingA = await createListing(seller);
    const pendingB = await createListing(seller);

    const approve = (listingId: unknown) =>
      request(app.getHttpServer())
        .post(`${API}/admin/listings/${listingId}/approve`)
        .set('Cookie', cookieHeader(adminCookies));

    const [resultA, resultB] = await Promise.all([approve(pendingA.id), approve(pendingB.id)]);
    expect([resultA.status, resultB.status].sort()).toEqual([200, 409]);
    const loser = resultA.status === 409 ? resultA : resultB;
    expect(loser.body.error.code).toBe('SELLER_QUOTA_EXCEEDED');

    expect(
      await prisma.carListing.count({
        where: { sellerId: seller.id, status: 'AVAILABLE' },
      }),
    ).toBe(3);
  });

  it('covers admin master data, fee schedules, soft deactivation BR-10, and no-DELETE guard', async () => {
    const stamp = `${Date.now()}${sequence}`.slice(-8);
    const buyer = await register('BUYER');

    await request(app.getHttpServer()).get(`${API}/admin/makes`).expect(401);
    await request(app.getHttpServer())
      .get(`${API}/admin/makes`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .expect(403);

    const makeRes = await request(app.getHttpServer())
      .post(`${API}/admin/makes`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ name: `${MASTER_PREFIX} Make ${stamp}` })
      .expect(201);
    const make = makeRes.body.data as { id: string; slug: string };

    const duplicate = await request(app.getHttpServer())
      .post(`${API}/admin/makes`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ name: `${MASTER_PREFIX} Make ${stamp}` })
      .expect(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_MASTER_DATA');

    const deactivatedMake = await request(app.getHttpServer())
      .patch(`${API}/admin/makes/${make.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ isActive: false, sortOrder: 42 })
      .expect(200);
    expect(deactivatedMake.body.data).toMatchObject({ isActive: false, sortOrder: 42 });

    const publicMakes = await request(app.getHttpServer()).get(`${API}/makes`).expect(200);
    expect(
      (publicMakes.body.data as Array<{ id: string }>).some((item) => item.id === make.id),
    ).toBe(false);

    const modelRes = await request(app.getHttpServer())
      .post(`${API}/admin/models`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ makeId: catalog.makeId, name: `${MASTER_PREFIX} Model ${stamp}` })
      .expect(201);
    const model = modelRes.body.data as { id: string };

    const adminModels = await request(app.getHttpServer())
      .get(`${API}/admin/models?makeId=${catalog.makeId}`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    expect(
      (adminModels.body.data as Array<{ id: string }>).some((item) => item.id === model.id),
    ).toBe(true);

    await request(app.getHttpServer())
      .patch(`${API}/admin/models/${model.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ isActive: false })
      .expect(200);

    const publicModels = await request(app.getHttpServer())
      .get(`${API}/makes/${catalog.makeId}/models`)
      .expect(200);
    expect(
      (publicModels.body.data as Array<{ id: string }>).some((item) => item.id === model.id),
    ).toBe(false);

    const bodyTypeRes = await request(app.getHttpServer())
      .post(`${API}/admin/body-types`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ name: `${MASTER_PREFIX} Body ${stamp}` })
      .expect(201);
    const bodyType = bodyTypeRes.body.data as { id: string };

    const adminBodyTypes = await request(app.getHttpServer())
      .get(`${API}/admin/body-types`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    expect(
      (adminBodyTypes.body.data as Array<{ id: string }>).some(
        (item) => item.id === bodyType.id,
      ),
    ).toBe(true);

    // Historical listing still resolves after its body type is deactivated (BR-10).
    const dealer = await register('DEALER');
    const listing = await createListing(dealer, 'SUBMIT', { bodyTypeId: bodyType.id });
    await setListingStatus(listing.id as string, 'AVAILABLE');
    await request(app.getHttpServer())
      .patch(`${API}/admin/body-types/${bodyType.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ isActive: false })
      .expect(200);

    const detail = await request(app.getHttpServer())
      .get(`${API}/listings/${listing.id}`)
      .expect(200);
    expect(detail.body.data.bodyType.id).toBe(bodyType.id);

    const publicBodyTypes = await request(app.getHttpServer())
      .get(`${API}/body-types`)
      .expect(200);
    expect(
      (publicBodyTypes.body.data as Array<{ id: string }>).some(
        (item) => item.id === bodyType.id,
      ),
    ).toBe(false);

    const provinceCode = `QA4${stamp.slice(-6)}`;
    const provinceRes = await request(app.getHttpServer())
      .post(`${API}/admin/provinces`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ name: `${MASTER_PREFIX} Province ${stamp}`, code: provinceCode })
      .expect(201);
    const province = provinceRes.body.data as {
      id: string;
      feeSchedule: { transferTaxRate: number } | null;
    };
    expect(province.feeSchedule?.transferTaxRate).toBe(0.02);

    const patchedProvince = await request(app.getHttpServer())
      .patch(`${API}/admin/provinces/${province.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ sortOrder: 99 })
      .expect(200);
    expect(patchedProvince.body.data).toMatchObject({ id: province.id, sortOrder: 99 });

    const feeBefore = await request(app.getHttpServer())
      .get(`${API}/admin/provinces/${province.id}/fee-schedule`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(200);
    expect(feeBefore.body.data.updatedBy).toBe(adminId);

    const emptyPatch = await request(app.getHttpServer())
      .patch(`${API}/admin/provinces/${province.id}/fee-schedule`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({})
      .expect(400);
    expect(emptyPatch.body.error.code).toBe('VALIDATION_ERROR');

    await request(app.getHttpServer())
      .patch(`${API}/admin/provinces/${province.id}/fee-schedule`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ transferTaxRate: 2 })
      .expect(400);

    const feeAfter = await request(app.getHttpServer())
      .patch(`${API}/admin/provinces/${province.id}/fee-schedule`)
      .set('Cookie', cookieHeader(adminCookies))
      .send({ licensePlateFee: 1_234_000 })
      .expect(200);
    expect(feeAfter.body.data).toMatchObject({
      licensePlateFee: 1_234_000,
      updatedBy: adminId,
    });

    await request(app.getHttpServer())
      .delete(`${API}/admin/makes/${make.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(404);
    await request(app.getHttpServer())
      .delete(`${API}/admin/provinces/${province.id}`)
      .set('Cookie', cookieHeader(adminCookies))
      .expect(404);
  });
});
