import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { FALLBACK_ON_ROAD_FEES, ON_ROAD_COST_DISCLAIMER } from '@drivex/shared';
import type { PrismaService } from '../../common/prisma/prisma.service';
import { OnRoadCostService } from './on-road-cost.service';

function makeMockPrisma(overrides: {
  listing?: { id: string; sellerId: string; status: string; askingPrice: bigint } | null;
  province?: { id: string; name: string } | null;
  schedule?: {
    transferTaxRate: number;
    licensePlateFee: bigint;
    roadMaintenanceFee: bigint;
    inspectionFee: bigint;
    civilInsuranceFee: bigint;
    effectiveFrom: Date;
  } | null;
}): PrismaService {
  return {
    carListing: {
      findUnique: jest.fn().mockResolvedValue(overrides.listing ?? null),
    },
    province: {
      findUnique: jest.fn().mockResolvedValue(overrides.province ?? null),
    },
    regionalFeeSchedule: {
      findUnique: jest.fn().mockResolvedValue(overrides.schedule ?? null),
    },
  } as unknown as PrismaService;
}

describe('OnRoadCostService (BR-06)', () => {
  it('computes itemized integer VND from regional_fee_schedules', async () => {
    const prisma = makeMockPrisma({
      listing: {
        id: 'listing-1',
        sellerId: 'seller-1',
        status: 'AVAILABLE',
        askingPrice: 685_000_000n,
      },
      province: { id: 'prov-hn', name: 'Hanoi' },
      schedule: {
        transferTaxRate: 0.02,
        licensePlateFee: 20_000_000n,
        roadMaintenanceFee: 1_560_000n,
        inspectionFee: 340_000n,
        civilInsuranceFee: 480_700n,
        effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
      },
    });

    const service = new OnRoadCostService(prisma);
    const result = await service.estimate('listing-1', 'prov-hn', null);

    expect(result).toEqual({
      listingId: 'listing-1',
      province: { id: 'prov-hn', name: 'Hanoi' },
      effectiveFrom: '2026-01-01',
      askingPrice: 685_000_000,
      transferTaxRate: 0.02,
      transferTaxAmount: 13_700_000,
      licensePlateFee: 20_000_000,
      roadMaintenanceFee: 1_560_000,
      inspectionFee: 340_000,
      civilInsuranceFee: 480_700,
      totalOnRoadCost: 721_080_700,
      fallbackApplied: false,
      disclaimer: ON_ROAD_COST_DISCLAIMER,
    });
  });

  it('applies fallback fees and flags fallbackApplied when regional schedule is missing', async () => {
    const prisma = makeMockPrisma({
      listing: {
        id: 'listing-1',
        sellerId: 'seller-1',
        status: 'RESERVED',
        askingPrice: 500_000_000n,
      },
      province: { id: 'prov-other', name: 'Can Tho' },
      schedule: null,
    });

    const service = new OnRoadCostService(prisma);
    const result = await service.estimate('listing-1', 'prov-other', null);

    const expectedTax = Math.round(500_000_000 * FALLBACK_ON_ROAD_FEES.transferTaxRate);
    expect(result.fallbackApplied).toBe(true);
    expect(result.transferTaxAmount).toBe(expectedTax);
    expect(result.totalOnRoadCost).toBe(
      500_000_000 +
        expectedTax +
        FALLBACK_ON_ROAD_FEES.licensePlateFee +
        FALLBACK_ON_ROAD_FEES.roadMaintenanceFee +
        FALLBACK_ON_ROAD_FEES.inspectionFee +
        FALLBACK_ON_ROAD_FEES.civilInsuranceFee,
    );
    expect(result.disclaimer).toBe(ON_ROAD_COST_DISCLAIMER);
  });

  it('rejects missing listing, private listing for guest, and invalid province', async () => {
    const notFoundService = new OnRoadCostService(makeMockPrisma({ listing: null }));
    await expect(notFoundService.estimate('missing', 'prov', null)).rejects.toThrow(
      NotFoundException,
    );

    const privateService = new OnRoadCostService(
      makeMockPrisma({
        listing: {
          id: 'listing-draft',
          sellerId: 'seller-1',
          status: 'DRAFT',
          askingPrice: 500_000_000n,
        },
      }),
    );
    await expect(privateService.estimate('listing-draft', 'prov', null)).rejects.toThrow(
      ForbiddenException,
    );

    const badProvinceService = new OnRoadCostService(
      makeMockPrisma({
        listing: {
          id: 'listing-1',
          sellerId: 'seller-1',
          status: 'AVAILABLE',
          askingPrice: 500_000_000n,
        },
        province: null,
      }),
    );
    await expect(badProvinceService.estimate('listing-1', 'bad-prov', null)).rejects.toThrow(
      BadRequestException,
    );
  });
});
