import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ON_ROAD_COST_DISCLAIMER } from '@drivex/shared';
import type { PrismaService } from '../../common/prisma/prisma.service';
import type { OnRoadCostService } from '../listings/on-road-cost.service';
import { ComparisonService } from './comparison.service';

const ID_A = '11111111-1111-4111-8111-111111111111';
const ID_B = '22222222-2222-4222-8222-222222222222';
const PROVINCE = '33333333-3333-4333-8333-333333333333';

function mockPrisma(listings: Array<Record<string, unknown>>, provinceFound = true): PrismaService {
  return {
    province: { findUnique: jest.fn().mockResolvedValue(provinceFound ? { id: PROVINCE } : null) },
    carListing: { findMany: jest.fn().mockResolvedValue(listings) },
  } as unknown as PrismaService;
}

function mockEstimator(): OnRoadCostService {
  return {
    estimate: jest.fn().mockResolvedValue({
      totalOnRoadCost: 721_080_700,
      fallbackApplied: false,
    }),
  } as unknown as OnRoadCostService;
}

function publicListing(id: string, status = 'AVAILABLE'): Record<string, unknown> {
  return {
    id,
    title: `Car ${id}`,
    status,
    askingPrice: 685_000_000n,
    manufacturingYear: 2021,
    mileageOdo: 34_000,
    transmission: 'AT',
    fuelType: 'GASOLINE',
  };
}

describe('ComparisonService (BR-13)', () => {
  it('aligns 2 public listings with a shared-province on-road estimate', async () => {
    const service = new ComparisonService(
      mockPrisma([publicListing(ID_A), publicListing(ID_B, 'RESERVED')]),
      mockEstimator(),
    );

    const result = await service.compare([ID_A, ID_B], PROVINCE);

    expect(result.provinceId).toBe(PROVINCE);
    expect(result.disclaimer).toBe(ON_ROAD_COST_DISCLAIMER);
    expect(result.vehicles.map((vehicle) => vehicle.listingId)).toEqual([ID_A, ID_B]);
    expect(result.vehicles[0]?.onRoadEstimate).toEqual({
      total: 721_080_700,
      fallbackApplied: false,
    });
  });

  it('rejects fewer than 2 vehicles with INVALID_COMPARISON_SIZE', async () => {
    const service = new ComparisonService(mockPrisma([]), mockEstimator());

    await expect(service.compare([ID_A], PROVINCE)).rejects.toMatchObject({
      response: { code: 'INVALID_COMPARISON_SIZE' },
    });
    expect(BadRequestException).toBeDefined();
  });

  it('rejects a Sold listing with LISTING_NOT_PUBLIC', async () => {
    const service = new ComparisonService(
      mockPrisma([publicListing(ID_A), publicListing(ID_B, 'SOLD')]),
      mockEstimator(),
    );

    await expect(service.compare([ID_A, ID_B], PROVINCE)).rejects.toMatchObject({
      response: { code: 'LISTING_NOT_PUBLIC' },
    });
    expect(NotFoundException).toBeDefined();
  });

  it('rejects an unknown province with VALIDATION_ERROR', async () => {
    const service = new ComparisonService(mockPrisma([], false), mockEstimator());

    await expect(service.compare([ID_A, ID_B], PROVINCE)).rejects.toMatchObject({
      response: { code: 'VALIDATION_ERROR' },
    });
  });
});
