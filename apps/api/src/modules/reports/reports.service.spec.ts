import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../common/prisma/prisma.service';
import { ReportsService } from './reports.service';

const LISTING = '11111111-1111-4111-8111-111111111111';
const REPORT = '22222222-2222-4222-8222-222222222222';
const BUYER = '33333333-3333-4333-8333-333333333333';
const ADMIN = '44444444-4444-4444-8444-444444444444';

function row(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: REPORT,
    reporterId: BUYER,
    listingId: LISTING,
    reasonCategory: 'STALE_SOLD',
    note: null,
    status: 'OPEN',
    resolutionAction: null,
    resolutionReason: null,
    resolvedBy: null,
    resolvedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function mockPrisma(options: {
  report?: Record<string, unknown> | null;
  createError?: unknown;
  listing?: Record<string, unknown> | null;
  listingStatus?: string;
}): PrismaService {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    listingReport: {
      findUnique: jest.fn().mockResolvedValue(options.report ?? null),
      update: jest.fn().mockImplementation(async ({ data }) => ({ ...row(), ...data })),
    },
    carListing: {
      findUnique: jest.fn().mockResolvedValue(options.listing ?? { id: LISTING }),
      update: jest.fn().mockResolvedValue({ id: LISTING, status: options.listingStatus ?? 'PENDING_APPROVAL' }),
    },
  };
  return {
    carListing: { findUnique: jest.fn().mockResolvedValue({ id: LISTING, status: 'AVAILABLE' }) },
    listingReport: {
      create: jest.fn().mockImplementation(async () => {
        if (options.createError) throw options.createError;
        return row();
      }),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findUnique: jest.fn().mockResolvedValue(options.report ?? null),
    },
    $transaction: jest.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
  } as unknown as PrismaService;
}

describe('ReportsService (BR-14, BR-15)', () => {
  it('maps a P2002 duplicate to DUPLICATE_OPEN_REPORT', async () => {
    const duplicate = new Prisma.PrismaClientKnownRequestError('duplicate', {
      code: 'P2002',
      clientVersion: '6.19.3',
    });
    const service = new ReportsService(mockPrisma({ createError: duplicate }));

    await expect(
      service.submit(BUYER, LISTING, { reasonCategory: 'STALE_SOLD' }),
    ).rejects.toMatchObject({ response: { code: 'DUPLICATE_OPEN_REPORT' } });
    expect(ConflictException).toBeDefined();
  });

  it('blocks REJECT without a non-empty reason', async () => {
    const service = new ReportsService(mockPrisma({ report: row() }));

    await expect(
      service.resolve(REPORT, ADMIN, { action: 'REJECT', reason: '   ' }),
    ).rejects.toMatchObject({ response: { code: 'REASON_REQUIRED' } });
    expect(BadRequestException).toBeDefined();
  });

  it('blocks resolution of an already RESOLVED report', async () => {
    const service = new ReportsService(mockPrisma({ report: row({ status: 'RESOLVED' }) }));

    await expect(service.resolve(REPORT, ADMIN, { action: 'DISMISS' })).rejects.toMatchObject({
      response: { code: 'REPORT_ALREADY_RESOLVED' },
    });
  });

  it('requeues a listing and records the audit trail', async () => {
    const service = new ReportsService(mockPrisma({ report: row() }));

    const result = await service.resolve(REPORT, ADMIN, { action: 'REQUEUE' });

    expect(result.listingStatus).toBe('PENDING_APPROVAL');
    expect(result.resolvedBy).toBe(ADMIN);
    expect(result.status).toBe('RESOLVED');
  });
});
