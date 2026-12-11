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
const EMAIL_PREFIX = 'm2.e2e.';
const TEST_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==',
  'base64',
);

interface CookieJar {
  access?: string;
  refresh?: string;
}

interface RegisteredSeller {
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
  otherMakeId: string;
  otherModelId: string;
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

describe('M2 inventory & media (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let catalog: CatalogIds;
  let sequence = 0;

  function nextCredentials(): { email: string; phone: string } {
    sequence += 1;
    const suffix = `${Date.now()}${sequence}`.slice(-8);
    return {
      email: `${EMAIL_PREFIX}${Date.now()}.${sequence}@drivex.vn`,
      phone: `09${suffix}`,
    };
  }

  async function registerSeller(
    role: 'DEALER' | 'INDIVIDUAL_SELLER',
  ): Promise<RegisteredSeller> {
    const credentials = nextCredentials();
    const seller =
      role === 'DEALER'
        ? {
            sellerType: 'DEALERSHIP',
            showroomName: 'M2 E2E Motors',
            showroomAddress: '1 E2E Avenue, Hanoi',
          }
        : { sellerType: 'INDIVIDUAL' };

    const response = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'M2 E2E Seller',
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role,
        seller,
      })
      .expect(201);

    return {
      ...credentials,
      id: response.body.data.user.id as string,
      cookies: extractCookies(response),
    };
  }

  async function registerBuyer(): Promise<RegisteredSeller> {
    const credentials = nextCredentials();
    const response = await request(app.getHttpServer())
      .post(`${API}/auth/register`)
      .send({
        fullName: 'M2 E2E Buyer',
        email: credentials.email,
        phone: credentials.phone,
        password: 'DriveX@12345',
        role: 'BUYER',
      })
      .expect(201);

    return {
      ...credentials,
      id: response.body.data.user.id as string,
      cookies: extractCookies(response),
    };
  }

  async function uploadImages(
    seller: RegisteredSeller,
    count = 3,
  ): Promise<Array<{ mediaId: string; url: string }>> {
    let call = request(app.getHttpServer())
      .post(`${API}/media/images`)
      .set('Cookie', cookieHeader(seller.cookies));

    for (let index = 0; index < count; index += 1) {
      call = call.attach('images', TEST_PNG, {
        filename: `car-${index}.png`,
        contentType: 'image/png',
      });
    }

    const response = await call.expect(201);
    return response.body.data as Array<{ mediaId: string; url: string }>;
  }

  function listingPayload(
    images: Array<{ mediaId: string }> = [],
    overrides: Record<string, unknown> = {},
  ): Record<string, unknown> {
    return {
      title: `M2 E2E Listing ${Date.now()}-${sequence}`,
      description: 'Clean used car.',
      makeId: catalog.makeId,
      modelId: catalog.modelId,
      bodyTypeId: catalog.bodyTypeId,
      provinceId: catalog.provinceId,
      manufacturingYear: 2021,
      mileageOdo: 32_000,
      transmission: 'AT',
      fuelType: 'GASOLINE',
      exteriorColor: 'White',
      origin: 'CKD Vietnam',
      askingPrice: 650_000_000,
      legalStatus: 'Private ownership, clean title, inspection valid.',
      images: images.map((image, index) => ({
        mediaId: image.mediaId,
        sortOrder: index,
        isPrimary: index === 0,
      })),
      ...overrides,
    };
  }

  async function createListing(
    seller: RegisteredSeller,
    mode: 'DRAFT' | 'SUBMIT',
    images: Array<{ mediaId: string }> = [],
    overrides: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    const response = await request(app.getHttpServer())
      .post(`${API}/listings`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send(listingPayload(images, { ...overrides, mode }))
      .expect(201);

    return response.body.data as Record<string, unknown>;
  }

  async function cleanupTestData(): Promise<void> {
    if (!prisma) {
      return;
    }

    const users = await prisma.user.findMany({
      where: { email: { startsWith: EMAIL_PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);

    if (userIds.length === 0) {
      return;
    }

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
      where: {
        OR: [{ buyerId: { in: userIds } }, { listingId: { in: listingIds } }],
      },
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

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useStaticAssets(resolve(process.cwd(), process.env.UPLOAD_DIR ?? './uploads'), {
      prefix: '/uploads/',
    });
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

    const bootstrap = await request(app.getHttpServer())
      .get(`${API}/catalog/bootstrap`)
      .expect(200);

    const makes = bootstrap.body.data.makes as Array<{
      id: string;
      name: string;
      models: Array<{ id: string; name: string }>;
    }>;
    const bodyTypes = bootstrap.body.data.bodyTypes as Array<{ id: string }>;
    const provinces = bootstrap.body.data.provinces as Array<{ id: string }>;
    const toyota = makes.find((make) => make.name === 'Toyota');
    const mazda = makes.find((make) => make.name === 'Mazda');

    if (!toyota || !mazda || !toyota.models[0] || !mazda.models[0]) {
      throw new Error('Seed catalog is missing Toyota/Mazda test data.');
    }

    catalog = {
      makeId: toyota.id,
      modelId: toyota.models[0].id,
      bodyTypeId: bodyTypes[0]!.id,
      provinceId: provinces[0]!.id,
      otherMakeId: mazda.id,
      otherModelId: mazda.models[0].id,
    };
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  it('uploads validated images, serves them, and rejects malformed content', async () => {
    const seller = await registerSeller('DEALER');

    const uploaded = await uploadImages(seller, 1);
    expect(uploaded).toHaveLength(1);
    expect(uploaded[0]).toMatchObject({ url: expect.stringMatching(/^\/uploads\//) });

    const served = await request(app.getHttpServer()).get(uploaded[0]!.url).expect(200);
    expect(served.headers['content-type']).toContain('image/png');

    const unsupported = await request(app.getHttpServer())
      .post(`${API}/media/images`)
      .set('Cookie', cookieHeader(seller.cookies))
      .attach('images', Buffer.from('not-an-image'), {
        filename: 'bad.png',
        contentType: 'image/png',
      })
      .expect(422);
    expect(unsupported.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    const tooLarge = await request(app.getHttpServer())
      .post(`${API}/media/images`)
      .set('Cookie', cookieHeader(seller.cookies))
      .attach('images', Buffer.alloc(5 * 1024 * 1024 + 10), {
        filename: 'huge.png',
        contentType: 'image/png',
      })
      .expect(422);
    expect(tooLarge.body.error.code).toBe('FILE_TOO_LARGE');

    let tooMany = request(app.getHttpServer())
      .post(`${API}/media/images`)
      .set('Cookie', cookieHeader(seller.cookies));
    for (let index = 0; index < 16; index += 1) {
      tooMany = tooMany.attach('images', TEST_PNG, {
        filename: `extra-${index}.png`,
        contentType: 'image/png',
      });
    }
    const tooManyResponse = await tooMany.expect(422);
    expect(tooManyResponse.body.error.code).toBe('TOO_MANY_FILES');

    const removed = await request(app.getHttpServer())
      .delete(`${API}/media/images/${uploaded[0]!.mediaId}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(removed.body.data.deleted).toBe(true);

    await request(app.getHttpServer())
      .delete(`${API}/media/images/${uploaded[0]!.mediaId}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(404);
  });

  it('blocks buyers from media uploads and blocks cross-seller media reuse', async () => {
    const buyer = await registerBuyer();
    const owner = await registerSeller('DEALER');
    const intruder = await registerSeller('DEALER');
    const [asset] = await uploadImages(owner, 1);

    await request(app.getHttpServer())
      .post(`${API}/media/images`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .attach('images', TEST_PNG, { filename: 'car.png', contentType: 'image/png' })
      .expect(403);

    const response = await request(app.getHttpServer())
      .post(`${API}/listings`)
      .set('Cookie', cookieHeader(intruder.cookies))
      .send(listingPayload([asset!], { mode: 'DRAFT' }))
      .expect(403);
    expect(response.body.error.code).toBe('NOT_RESOURCE_OWNER');
  });

  it('creates drafts without photos and enforces BR-02 on submit', async () => {
    const seller = await registerSeller('DEALER');

    const draft = await createListing(seller, 'DRAFT');
    expect(draft).toMatchObject({ status: 'DRAFT', images: [] });

    const submitWithoutPhotos = await request(app.getHttpServer())
      .post(`${API}/listings/${draft.id}/submit`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(422);
    expect(submitWithoutPhotos.body.error.code).toBe('IMAGE_COUNT_INVALID');

    const images = await uploadImages(seller, 3);
    const patched = await request(app.getHttpServer())
      .patch(`${API}/listings/${draft.id}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({
        images: images.map((image, index) => ({
          mediaId: image.mediaId,
          sortOrder: index,
          isPrimary: index === 0,
        })),
      })
      .expect(200);
    expect(patched.body.data.images).toHaveLength(3);

    const submitted = await request(app.getHttpServer())
      .post(`${API}/listings/${draft.id}/submit`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(submitted.body.data.status).toBe('PENDING_APPROVAL');

    const editUnderReview = await request(app.getHttpServer())
      .patch(`${API}/listings/${draft.id}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ description: 'Changed while under review.' })
      .expect(409);
    expect(editUnderReview.body.error.code).toBe('LISTING_UNDER_REVIEW');
  });

  it('creates a submitted listing and keeps non-critical edits live', async () => {
    const seller = await registerSeller('DEALER');
    const images = await uploadImages(seller, 3);
    const listing = await createListing(seller, 'SUBMIT', images);

    expect(listing.status).toBe('PENDING_APPROVAL');
    expect((listing.images as unknown[]).length).toBe(3);

    await prisma.carListing.update({
      where: { id: listing.id as string },
      data: { status: 'AVAILABLE', approvedAt: new Date(), publishedAt: new Date() },
    });

    const nonCritical = await request(app.getHttpServer())
      .patch(`${API}/listings/${listing.id}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ description: 'Non-critical description update.' })
      .expect(200);
    expect(nonCritical.body.data.status).toBe('AVAILABLE');

    const critical = await request(app.getHttpServer())
      .patch(`${API}/listings/${listing.id}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ askingPrice: 655_000_000 })
      .expect(200);
    expect(critical.body.data).toMatchObject({
      status: 'PENDING_APPROVAL',
      publishedAt: null,
    });
  });

  it('validates master data, model ownership, and the 1990 year floor', async () => {
    const seller = await registerSeller('DEALER');

    const invalidYear = await request(app.getHttpServer())
      .post(`${API}/listings`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send(listingPayload([], { mode: 'DRAFT', manufacturingYear: 1989 }))
      .expect(400);
    expect(invalidYear.body.error.code).toBe('VALIDATION_ERROR');

    const invalidModel = await request(app.getHttpServer())
      .post(`${API}/listings`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send(
        listingPayload([], {
          mode: 'DRAFT',
          makeId: catalog.otherMakeId,
          modelId: catalog.modelId,
        }),
      )
      .expect(409);
    expect(invalidModel.body.error.code).toBe('INVALID_MODEL_FOR_MAKE');
  });

  it('manages available/reserved/sold transitions and the BR-08 cascade', async () => {
    const seller = await registerSeller('DEALER');
    const buyer = await registerBuyer();
    const images = await uploadImages(seller, 3);
    const listing = await createListing(seller, 'SUBMIT', images);

    await prisma.carListing.update({
      where: { id: listing.id as string },
      data: { status: 'AVAILABLE', approvedAt: new Date(), publishedAt: new Date() },
    });

    const appointment = await prisma.testDriveAppointment.create({
      data: {
        listingId: listing.id as string,
        buyerId: buyer.id,
        sellerId: seller.id,
        scheduledDate: new Date('2030-01-15'),
        timeSlot: 'SLOT_09_00_10_30',
        buyerName: 'M2 E2E Buyer',
        buyerPhone: buyer.phone,
        status: 'PENDING',
      },
    });

    const reserved = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/reserve`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(reserved.body.data.status).toBe('RESERVED');

    const unreserved = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/unreserve`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(unreserved.body.data.status).toBe('AVAILABLE');

    const withoutConfirm = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/sold`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({})
      .expect(400);
    expect(withoutConfirm.body.error.code).toBe('CONFIRMATION_REQUIRED');

    const sold = await request(app.getHttpServer())
      .post(`${API}/listings/${listing.id}/sold`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ confirm: true })
      .expect(200);
    expect(sold.body.data.status).toBe('SOLD');

    const cancelled = await prisma.testDriveAppointment.findUniqueOrThrow({
      where: { id: appointment.id },
    });
    expect(cancelled).toMatchObject({
      status: 'CANCELLED',
      cancellationReason: 'Vehicle has been sold',
      cancelledBy: 'SYSTEM',
    });

    const locked = await request(app.getHttpServer())
      .patch(`${API}/listings/${listing.id}`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send({ description: 'Attempted sold edit.' })
      .expect(409);
    expect(locked.body.error.code).toBe('LISTING_LOCKED');
  });

  it('enforces the individual seller quota on submit and unreserve', async () => {
    const seller = await registerSeller('INDIVIDUAL_SELLER');

    for (let index = 0; index < 3; index += 1) {
      const images = await uploadImages(seller, 3);
      const listing = await createListing(seller, 'SUBMIT', images);
      await prisma.carListing.update({
        where: { id: listing.id as string },
        data: { status: 'AVAILABLE', approvedAt: new Date(), publishedAt: new Date() },
      });
    }

    const summary = await request(app.getHttpServer())
      .get(`${API}/seller/summary`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(200);
    expect(summary.body.data).toMatchObject({ available: 3, total: 3 });

    const extraImages = await uploadImages(seller, 3);
    const quota = await request(app.getHttpServer())
      .post(`${API}/listings`)
      .set('Cookie', cookieHeader(seller.cookies))
      .send(listingPayload(extraImages, { mode: 'SUBMIT' }))
      .expect(409);
    expect(quota.body.error.code).toBe('SELLER_QUOTA_EXCEEDED');

    const reservedDraft = await createListing(seller, 'DRAFT');
    await prisma.carListing.update({
      where: { id: reservedDraft.id as string },
      data: { status: 'RESERVED' },
    });

    const unreserve = await request(app.getHttpServer())
      .post(`${API}/listings/${reservedDraft.id}/unreserve`)
      .set('Cookie', cookieHeader(seller.cookies))
      .expect(409);
    expect(unreserve.body.error.code).toBe('SELLER_QUOTA_EXCEEDED');
  });

  it('enforces ownership, role, and auth on seller inventory endpoints', async () => {
    const owner = await registerSeller('DEALER');
    const other = await registerSeller('DEALER');
    const buyer = await registerBuyer();
    const draft = await createListing(owner, 'DRAFT');

    const foreignEdit = await request(app.getHttpServer())
      .patch(`${API}/listings/${draft.id}`)
      .set('Cookie', cookieHeader(other.cookies))
      .send({ description: 'Hijacked.' })
      .expect(403);
    expect(foreignEdit.body.error.code).toBe('NOT_RESOURCE_OWNER');

    await request(app.getHttpServer())
      .get(`${API}/seller/listings`)
      .set('Cookie', cookieHeader(buyer.cookies))
      .expect(403);

    await request(app.getHttpServer()).get(`${API}/seller/listings`).expect(401);

    const ownList = await request(app.getHttpServer())
      .get(`${API}/seller/listings?status=DRAFT`)
      .set('Cookie', cookieHeader(owner.cookies))
      .expect(200);
    expect(ownList.body.meta.total).toBe(1);
    expect(ownList.body.data[0].id).toBe(draft.id);
  });
});
