/**
 * Idempotent development seed.
 * - Master data: 63 provinces + fee schedules, makes/models, body types (`§8.1–8.2`).
 * - Accounts: admin + buyer + 2 dealers + 1 individual seller (`§8.3`, `Q-04A`).
 * - Inventory: 13 prototype-parity listings (statuses preserved).
 * - v1.1 fixtures: one OPEN report and one UNREAD price-drop alert for demo buyer.
 * Demo accounts are created only when `SEED_DEMO=true` (default in `.env.example`).
 */
import { createHash } from 'node:crypto';
import { PrismaClient, type ListingStatus } from '@prisma/client';
import argon2 from 'argon2';
import { LISTINGS } from './data/listings';
import { PROVINCES } from './data/provinces';

const prisma = new PrismaClient();

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'DriveX@12345';
const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL ?? 'admin@drivex.vn').toLowerCase();
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? DEMO_PASSWORD;
const SEED_DEMO = (process.env.SEED_DEMO ?? 'true') === 'true';

function stableUuid(key: string): string {
  const hash = createHash('sha1').update(key).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const MAKES: Array<{ name: string; models: string[] }> = [
  { name: 'Toyota', models: ['Camry', 'Corolla Cross', 'Vios'] },
  { name: 'Mazda', models: ['CX-5', 'Mazda3'] },
  { name: 'Hyundai', models: ['Accent', 'Tucson'] },
  { name: 'Honda', models: ['CR-V', 'City'] },
  { name: 'VinFast', models: ['VF8', 'Lux A2.0'] },
  { name: 'Ford', models: ['Everest', 'Ranger'] },
  { name: 'Kia', models: ['Seltos'] },
  { name: 'Mitsubishi', models: ['Xpander'] },
];

const BODY_TYPES = ['Sedan', 'SUV / Crossover', 'Hatchback', 'MPV', 'Pickup'];

const SELLERS = [
  {
    key: 'hoangnam',
    email: 'sales@hoangnamauto.vn',
    phone: '0912888369',
    fullName: 'Hoang Nam Tran',
    sellerType: 'DEALERSHIP' as const,
    showroomName: 'Hoang Nam Auto Hanoi',
    showroomAddress: '88 Pham Hung, Nam Tu Liem, Hanoi',
    storefrontSlug: 'hoang-nam-auto-hanoi',
    bio: 'Trusted B2C used-car showroom in Hanoi specializing in inspected late-model sedans and SUVs with transparent ODO history.',
    province: 'Hà Nội',
  },
  {
    key: 'saigon',
    email: 'contact@saigonpremiumauto.vn',
    phone: '0938777999',
    fullName: 'Duc Minh Vo',
    sellerType: 'DEALERSHIP' as const,
    showroomName: 'Saigon Premium Auto',
    showroomAddress: '215 Nguyen Van Linh, District 7, Ho Chi Minh City',
    storefrontSlug: 'saigon-premium-auto',
    bio: 'Southern Vietnam certified showroom offering verified single-owner family SUVs and executive sedans.',
    province: 'TP. Hồ Chí Minh',
  },
  {
    key: 'thaovy',
    email: 'thaovy.pham@gmail.com',
    phone: '0905321654',
    fullName: 'Thao Vy Pham',
    sellerType: 'INDIVIDUAL' as const,
    showroomName: null,
    showroomAddress: null,
    storefrontSlug: 'thao-vy-pham',
    bio: 'Individual car owner selling well-maintained family vehicles in Da Nang with complete maintenance records.',
    province: 'Đà Nẵng',
  },
];

async function seedProvinces(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();

  for (const [index, province] of PROVINCES.entries()) {
    const record = await prisma.province.upsert({
      where: { code: province.code },
      update: { name: province.name, slug: province.slug, sortOrder: index },
      create: {
        code: province.code,
        name: province.name,
        slug: province.slug,
        sortOrder: index,
      },
    });
    ids.set(province.name, record.id);

    const isPremiumPlate = province.name === 'Hà Nội' || province.name === 'TP. Hồ Chí Minh';
    await prisma.regionalFeeSchedule.upsert({
      where: { provinceId: record.id },
      update: {},
      create: {
        provinceId: record.id,
        transferTaxRate: 0.02,
        licensePlateFee: isPremiumPlate ? 20_000_000n : 1_000_000n,
        roadMaintenanceFee: 1_560_000n,
        inspectionFee: 340_000n,
        civilInsuranceFee: 480_700n,
        effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
      },
    });
  }

  return ids;
}

async function seedCatalog(): Promise<{
  makeIds: Map<string, string>;
  modelIds: Map<string, string>;
  bodyTypeIds: Map<string, string>;
}> {
  const makeIds = new Map<string, string>();
  const modelIds = new Map<string, string>();
  const bodyTypeIds = new Map<string, string>();

  for (const [index, make] of MAKES.entries()) {
    const record = await prisma.make.upsert({
      where: { name: make.name },
      update: { sortOrder: index, isActive: true },
      create: { name: make.name, slug: slugify(make.name), sortOrder: index },
    });
    makeIds.set(make.name, record.id);

    for (const [modelIndex, model] of make.models.entries()) {
      const modelRecord = await prisma.model.upsert({
        where: { makeId_slug: { makeId: record.id, slug: slugify(model) } },
        update: { name: model, sortOrder: modelIndex, isActive: true },
        create: {
          makeId: record.id,
          name: model,
          slug: slugify(model),
          sortOrder: modelIndex,
        },
      });
      modelIds.set(`${make.name}::${model}`, modelRecord.id);
    }
  }

  for (const [index, bodyType] of BODY_TYPES.entries()) {
    const record = await prisma.bodyType.upsert({
      where: { name: bodyType },
      update: { sortOrder: index, isActive: true },
      create: { name: bodyType, slug: slugify(bodyType), sortOrder: index },
    });
    bodyTypeIds.set(bodyType, record.id);
  }

  return { makeIds, modelIds, bodyTypeIds };
}

async function seedUsers(provinceIds: Map<string, string>): Promise<{
  adminId: string;
  buyerId: string;
  sellerIds: Map<string, string>;
}> {
  const passwordHash = await argon2.hash(ADMIN_PASSWORD, { type: argon2.argon2id });
  const demoHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { isActive: true, passwordHash },
    create: {
      email: ADMIN_EMAIL,
      phone: '0901222333',
      passwordHash,
      fullName: 'Lan Anh Le',
      role: 'ADMIN',
      provinceId: provinceIds.get('TP. Hồ Chí Minh'),
    },
  });

  if (!SEED_DEMO) {
    return { adminId: admin.id, buyerId: admin.id, sellerIds: new Map() };
  }

  const buyer = await prisma.user.upsert({
    where: { email: 'tuan.nguyen@drivex.vn' },
    update: { isActive: true, passwordHash: demoHash },
    create: {
      email: 'tuan.nguyen@drivex.vn',
      phone: '0908456789',
      passwordHash: demoHash,
      fullName: 'Minh Tuan Nguyen',
      role: 'BUYER',
      provinceId: provinceIds.get('TP. Hồ Chí Minh'),
    },
  });

  const sellerIds = new Map<string, string>();

  for (const seller of SELLERS) {
    const user = await prisma.user.upsert({
      where: { email: seller.email },
      update: { isActive: true },
      create: {
        email: seller.email,
        phone: seller.phone,
        passwordHash: demoHash,
        fullName: seller.fullName,
        role: seller.sellerType === 'DEALERSHIP' ? 'DEALER' : 'INDIVIDUAL_SELLER',
        provinceId: provinceIds.get(seller.province),
      },
    });
    sellerIds.set(seller.key, user.id);

    // v2.0 KYC demo states: hoangnam VERIFIED, saigon PENDING, individual NOT_SUBMITTED.
    const kyc =
      seller.key === 'hoangnam'
        ? {
            kycStatus: 'VERIFIED' as const,
            kycSubmittedAt: new Date('2026-11-01T00:00:00.000Z'),
            kycDecidedBy: admin.id,
            kycDecidedAt: new Date('2026-11-02T00:00:00.000Z'),
            kycDecisionReason: null,
          }
        : seller.key === 'saigon'
          ? {
              kycStatus: 'PENDING' as const,
              kycSubmittedAt: new Date('2026-12-10T00:00:00.000Z'),
              kycDecidedBy: null,
              kycDecidedAt: null,
              kycDecisionReason: null,
            }
          : {
              kycStatus: 'NOT_SUBMITTED' as const,
              kycSubmittedAt: null,
              kycDecidedBy: null,
              kycDecidedAt: null,
              kycDecisionReason: null,
            };

    await prisma.sellerProfile.upsert({
      where: { userId: user.id },
      update: {
        sellerType: seller.sellerType,
        showroomName: seller.showroomName,
        showroomAddress: seller.showroomAddress,
        storefrontSlug: seller.storefrontSlug,
        bio: seller.bio,
        ...kyc,
      },
      create: {
        userId: user.id,
        sellerType: seller.sellerType,
        showroomName: seller.showroomName,
        showroomAddress: seller.showroomAddress,
        storefrontSlug: seller.storefrontSlug,
        bio: seller.bio,
        ...kyc,
      },
    });
  }

  return { adminId: admin.id, buyerId: buyer.id, sellerIds };
}

async function seedListings(
  provinceIds: Map<string, string>,
  catalog: Awaited<ReturnType<typeof seedCatalog>>,
  accounts: Awaited<ReturnType<typeof seedUsers>>,
): Promise<void> {
  if (!SEED_DEMO) {
    return;
  }

  const bodyTypeIds = catalog.bodyTypeIds;
  const makeIds = catalog.makeIds;
  const modelIds = catalog.modelIds;

  for (const listing of LISTINGS) {
    const makeId = makeIds.get(listing.make);
    const modelId = modelIds.get(`${listing.make}::${listing.model}`);
    const bodyTypeId = bodyTypeIds.get(listing.bodyType);
    const provinceId = provinceIds.get(listing.province);
    const sellerId = accounts.sellerIds.get(listing.sellerKey);

    if (!makeId || !modelId || !bodyTypeId || !provinceId || !sellerId) {
      throw new Error(`Seed mapping missing for listing ${listing.key} (${listing.title})`);
    }

    const isApproved = ['AVAILABLE', 'RESERVED', 'SOLD'].includes(listing.status);
    const searchText = normalizeSearch(
      [
        listing.title,
        listing.make,
        listing.model,
        listing.bodyType,
        listing.province,
      ].join(' '),
    );

    const data = {
      sellerId,
      makeId,
      modelId,
      bodyTypeId,
      provinceId,
      title: listing.title,
      description: listing.description,
      manufacturingYear: listing.year,
      mileageOdo: listing.odo,
      transmission: listing.transmission,
      fuelType: listing.fuelType,
      exteriorColor: listing.exteriorColor,
      origin: listing.origin,
      askingPrice: BigInt(listing.price),
      legalStatus: listing.legalStatus,
      status: listing.status as ListingStatus,
      rejectionReason: listing.rejectionReason ?? null,
      searchText,
      submittedAt: new Date(listing.submittedAt),
      approvedAt: listing.approvedAt ? new Date(listing.approvedAt) : null,
      publishedAt: listing.publishedAt ? new Date(listing.publishedAt) : null,
      soldAt: listing.soldAt ? new Date(listing.soldAt) : null,
      approvedBy: isApproved ? accounts.adminId : null,
    };

    await prisma.carListing.upsert({
      where: { id: stableUuid(`listing:${listing.key}`) },
      update: data,
      create: { id: stableUuid(`listing:${listing.key}`), ...data },
    });
  }

  const wishlistListingIds = ['car-01', 'car-02', 'car-09'].map((key) =>
    stableUuid(`listing:${key}`),
  );

  for (const listingId of wishlistListingIds) {
    await prisma.wishlist.upsert({
      where: { buyerId_listingId: { buyerId: accounts.buyerId, listingId } },
      update: {},
      create: { buyerId: accounts.buyerId, listingId },
    });
  }
}

/** v1.1 additive fixtures for comparison/report/alert demos (idempotent by stable UUID). */
async function seedV11Fixtures(accounts: Awaited<ReturnType<typeof seedUsers>>): Promise<void> {
  if (!SEED_DEMO) {
    return;
  }

  const reportedListingId = stableUuid('listing:car-01');
  const alertListingId = stableUuid('listing:car-02');

  await prisma.listingReport.upsert({
    where: { id: stableUuid('report:v1.1:car-01') },
    update: {},
    create: {
      id: stableUuid('report:v1.1:car-01'),
      reporterId: accounts.buyerId,
      listingId: reportedListingId,
      reasonCategory: 'STALE_SOLD',
      note: 'Demo report: listing may already be sold elsewhere.',
    },
  });

  await prisma.priceDropAlert.upsert({
    where: { id: stableUuid('alert:v1.1:car-02') },
    update: {},
    create: {
      id: stableUuid('alert:v1.1:car-02'),
      buyerId: accounts.buyerId,
      listingId: alertListingId,
      oldPrice: 765_000_000n,
      newPrice: 735_000_000n,
      approvalEventId: stableUuid('approval-event:v1.1:car-02'),
      status: 'UNREAD',
    },
  });
}

/** v2.0 fixtures: HELD deposit + SCHEDULED inspection + sample chat on verified dealer's car-02. */
async function seedV2Fixtures(accounts: Awaited<ReturnType<typeof seedUsers>>): Promise<void> {
  if (!SEED_DEMO) return;
  const sellerId = accounts.sellerIds.get('hoangnam');
  if (!sellerId) return;
  const listingId = stableUuid('listing:car-02');
  const depositId = stableUuid('deposit:v2:car-02');
  const inspectionId = stableUuid('inspection:v2:car-02');
  const threadId = stableUuid('chat:v2:car-02');

  await prisma.escrowDeposit.upsert({
    where: { id: depositId },
    update: {},
    create: {
      id: depositId,
      buyerId: accounts.buyerId,
      sellerId,
      listingId,
      askingPriceSnapshot: 765_000_000n,
      depositAmount: 20_000_000n,
      status: 'HELD',
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      paymentTokenHash: 'seed-sandbox-token-hash-car02',
      gatewayRef: 'sandbox_seed_car02',
      idempotencyKey: stableUuid('deposit:v2:car-02:idempotency'),
    },
  });

  await prisma.escrowLedgerEntry.upsert({
    where: { id: stableUuid('ledger:v2:car-02:hold') },
    update: {},
    create: {
      id: stableUuid('ledger:v2:car-02:hold'),
      depositId,
      eventType: 'HOLD',
      amount: 20_000_000n,
      actorId: accounts.buyerId,
      gatewayEventId: 'seed-hold-car02',
    },
  });

  await prisma.inspection.upsert({
    where: { id: inspectionId },
    update: {},
    create: {
      id: inspectionId,
      depositId,
      listingId,
      buyerId: accounts.buyerId,
      sellerId,
      externalRef: 'seed-inspector-hanoi',
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      status: 'SCHEDULED',
    },
  });

  await prisma.escrowDeposit.update({
    where: { id: depositId },
    data: { inspectionId },
  });

  await prisma.chatThread.upsert({
    where: { id: threadId },
    update: {},
    create: {
      id: threadId,
      listingId,
      buyerId: accounts.buyerId,
      sellerId,
      status: 'ACTIVE',
      lastMessageAt: new Date(),
    },
  });

  await prisma.chatMessage.upsert({
    where: { id: stableUuid('chatmsg:v2:car-02:1') },
    update: {},
    create: {
      id: stableUuid('chatmsg:v2:car-02:1'),
      threadId,
      senderId: accounts.buyerId,
      body: 'Hello, is the CX-5 still available for inspection this weekend?',
    },
  });
}

async function main(): Promise<void> {
  const provinceIds = await seedProvinces();
  const catalog = await seedCatalog();
  const accounts = await seedUsers(provinceIds);
  await seedListings(provinceIds, catalog, accounts);
  await seedV11Fixtures(accounts);
  await seedV2Fixtures(accounts);

  const [provinces, makes, models, bodyTypes, users, listings, reports, alerts] =
    await Promise.all([
      prisma.province.count(),
      prisma.make.count(),
      prisma.model.count(),
      prisma.bodyType.count(),
      prisma.user.count(),
      prisma.carListing.count(),
      prisma.listingReport.count(),
      prisma.priceDropAlert.count(),
    ]);

  console.log(
    `Seed complete: ${provinces} provinces, ${makes} makes, ${models} models, ` +
      `${bodyTypes} body types, ${users} users, ${listings} listings, ` +
      `${reports} reports, ${alerts} price-drop alerts.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
