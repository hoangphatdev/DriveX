import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  BodyTypeDto,
  CatalogBootstrapDto,
  MakeDto,
  MakeSummaryDto,
  ModelDto,
  ProvinceDto,
} from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * `GET /catalog/bootstrap` — active makes with nested active models,
   * active body types, and active provinces in one round trip.
   */
  async bootstrap(): Promise<CatalogBootstrapDto> {
    const [makes, bodyTypes, provinces] = await Promise.all([
      this.prisma.make.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          models: {
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            select: { id: true, name: true, slug: true, makeId: true },
          },
        },
      }),
      this.prisma.bodyType.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, slug: true },
      }),
      this.prisma.province.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, code: true, name: true, slug: true },
      }),
    ]);

    return {
      makes: makes satisfies MakeDto[],
      bodyTypes: bodyTypes satisfies BodyTypeDto[],
      provinces: provinces satisfies ProvinceDto[],
    };
  }

  /** `GET /makes` — active makes only. */
  listMakes(): Promise<MakeSummaryDto[]> {
    return this.prisma.make.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true },
    });
  }

  /** `GET /makes/:makeId/models` — active models for an active make. */
  async listModels(makeId: string): Promise<ModelDto[]> {
    const make = await this.prisma.make.findFirst({
      where: { id: makeId, isActive: true },
      select: { id: true },
    });

    if (!make) {
      throw new NotFoundException({
        code: 'MASTER_DATA_NOT_FOUND',
        message: 'Vehicle make was not found.',
      });
    }

    return this.prisma.model.findMany({
      where: { makeId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, makeId: true },
    });
  }

  /** `GET /body-types` — active body types only. */
  listBodyTypes(): Promise<BodyTypeDto[]> {
    return this.prisma.bodyType.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true },
    });
  }

  /** `GET /provinces` — active provinces only. */
  listProvinces(): Promise<ProvinceDto[]> {
    return this.prisma.province.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, code: true, name: true, slug: true },
    });
  }
}
