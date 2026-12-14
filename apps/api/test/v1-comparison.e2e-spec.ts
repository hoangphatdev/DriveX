import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';

function compareUrl(ids: string[], provinceId: string): string {
  const params = new URLSearchParams();
  for (const id of ids) {
    params.append('listingIds', id);
  }
  params.set('provinceId', provinceId);
  return `${API}/comparisons?${params.toString()}`;
}

describe('V1 Comparison endpoint #57 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let publicIds: string[];
  let extraPublicIds: string[];
  let soldId: string;
  let provinceId: string;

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
    const publicListings = await prisma.carListing.findMany({
      where: { status: { in: ['AVAILABLE', 'RESERVED'] } },
      select: { id: true },
      take: 4,
    });
    const soldListing = await prisma.carListing.findFirst({
      where: { status: 'SOLD' },
      select: { id: true },
    });
    const province = await prisma.province.findFirst({ where: { isActive: true } });

    publicIds = publicListings.slice(0, 2).map((listing) => listing.id);
    extraPublicIds = publicListings.slice(2, 4).map((listing) => listing.id);
    soldId = soldListing?.id ?? '';
    provinceId = province?.id ?? '';

    if (publicIds.length < 2 || extraPublicIds.length < 2 || !soldId || !provinceId) {
      throw new Error('V1 comparison e2e requires seeded public/SOLD listings and a province.');
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('compares 2 public vehicles for a Guest with a shared-province estimate', async () => {
    const startedAt = Date.now();
    const response = await request(app.getHttpServer()).get(compareUrl(publicIds, provinceId));
    const elapsedMs = Date.now() - startedAt;
    console.log(`comparison p95 sample: ${elapsedMs}ms (NFR-07 target < 500ms)`);

    expect(elapsedMs).toBeLessThan(500);
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.vehicles).toHaveLength(2);
    expect(response.body.data.provinceId).toBe(provinceId);
    expect(response.body.data.vehicles[0].onRoadEstimate.total).toBeGreaterThan(0);
    expect(response.body.data.disclaimer).toContain('reference estimates');
  });

  it('rejects a single vehicle with INVALID_COMPARISON_SIZE', async () => {
    const response = await request(app.getHttpServer()).get(compareUrl([publicIds[0]!], provinceId));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_COMPARISON_SIZE');
  });

  it('rejects more than 3 vehicles with INVALID_COMPARISON_SIZE', async () => {
    const response = await request(app.getHttpServer()).get(
      compareUrl([...publicIds, ...extraPublicIds], provinceId),
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_COMPARISON_SIZE');
  });

  it('rejects a Sold vehicle with LISTING_NOT_PUBLIC', async () => {
    const response = await request(app.getHttpServer()).get(
      compareUrl([publicIds[0]!, soldId], provinceId),
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('LISTING_NOT_PUBLIC');
  });

  it('rejects an unknown province with VALIDATION_ERROR', async () => {
    const response = await request(app.getHttpServer()).get(
      compareUrl(publicIds, '99999999-9999-4999-8999-999999999999'),
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
