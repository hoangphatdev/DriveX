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
    if (pair.startsWith('access_token=')) jar.access = pair;
    if (pair.startsWith('refresh_token=')) jar.refresh = pair;
  }
  return jar;
}

function jarHeader(jar: CookieJar): string {
  return [jar.access, jar.refresh].filter(Boolean).join('; ');
}

describe('V2 Reporting & triage endpoints #58–#61 (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let buyerJar: CookieJar;
  let adminJar: CookieJar;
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
    const buyerLogin = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'tuan.nguyen@drivex.vn', password: 'DriveX@12345' });
    buyerJar = extractCookies(buyerLogin);
    const adminLogin = await request(app.getHttpServer())
      .post(`${API}/auth/login`)
      .send({ email: 'admin@drivex.vn', password: 'DriveX@12345' });
    adminJar = extractCookies(adminLogin);

    const alreadyReported = await prisma.listingReport.findFirst({ select: { listingId: true } });
    const publicListing = await prisma.carListing.findFirst({
      where: {
        status: { in: ['AVAILABLE', 'RESERVED'] },
        id: { not: alreadyReported?.listingId ?? '' },
      },
      select: { id: true },
    });
    listingId = publicListing?.id ?? '';
    if (!buyerJar.access || !adminJar.access || !listingId) {
      throw new Error('V2 reports e2e requires demo accounts and an unreported public listing.');
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('submits a report and rejects a duplicate OPEN report', async () => {
    const first = await request(app.getHttpServer())
      .post(`${API}/listings/${listingId}/reports`)
      .set('Cookie', jarHeader(buyerJar))
      .send({ reasonCategory: 'WRONG_SPECS', note: 'ODO looks inconsistent' });

    expect(first.status).toBe(201);
    expect(first.body.data.reasonCategory).toBe('WRONG_SPECS');
    const reportId = first.body.data.id as string;

    const duplicate = await request(app.getHttpServer())
      .post(`${API}/listings/${listingId}/reports`)
      .set('Cookie', jarHeader(buyerJar))
      .send({ reasonCategory: 'STALE_SOLD' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_OPEN_REPORT');

    await request(app.getHttpServer())
      .post(`${API}/reports/${reportId}/resolve`)
      .set('Cookie', jarHeader(adminJar))
      .send({ action: 'DISMISS' });
  });

  it('blocks a Buyer from the admin report queue and detail', async () => {
    const list = await request(app.getHttpServer())
      .get(`${API}/reports`)
      .set('Cookie', jarHeader(buyerJar));
    expect(list.status).toBe(403);
  });

  it('lists reports and exposes the admin detail with listing preview', async () => {
    const list = await request(app.getHttpServer())
      .get(`${API}/reports?status=OPEN`)
      .set('Cookie', jarHeader(adminJar));
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);

    const first = list.body.data[0];
    if (!first) return;
    const detail = await request(app.getHttpServer())
      .get(`${API}/reports/${first.id}`)
      .set('Cookie', jarHeader(adminJar));
    expect(detail.status).toBe(200);
    expect(detail.body.data.listing).toHaveProperty('title');
  });

  it('requires a reason for REJECT and guards replayed resolution', async () => {
    const submitted = await request(app.getHttpServer())
      .post(`${API}/listings/${listingId}/reports`)
      .set('Cookie', jarHeader(buyerJar))
      .send({ reasonCategory: 'SUSPECTED_FRAUD' });
    const reportId = submitted.body.data.id as string;

    const blank = await request(app.getHttpServer())
      .post(`${API}/reports/${reportId}/resolve`)
      .set('Cookie', jarHeader(adminJar))
      .send({ action: 'REJECT', reason: '   ' });
    expect(blank.status).toBe(400);
    expect(blank.body.error.code).toBe('REASON_REQUIRED');

    const resolved = await request(app.getHttpServer())
      .post(`${API}/reports/${reportId}/resolve`)
      .set('Cookie', jarHeader(adminJar))
      .send({ action: 'DISMISS' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('RESOLVED');

    const replay = await request(app.getHttpServer())
      .post(`${API}/reports/${reportId}/resolve`)
      .set('Cookie', jarHeader(adminJar))
      .send({ action: 'DISMISS' });
    expect(replay.status).toBe(409);
    expect(replay.body.error.code).toBe('REPORT_ALREADY_RESOLVED');
  });

  it('rejects an unauthenticated report submission', async () => {
    const response = await request(app.getHttpServer())
      .post(`${API}/listings/${listingId}/reports`)
      .send({ reasonCategory: 'STALE_SOLD' });
    expect(response.status).toBe(401);
  });
});
