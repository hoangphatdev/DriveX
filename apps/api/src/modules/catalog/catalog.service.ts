import { Injectable } from '@nestjs/common';
import type {
  BodyTypeDto,
  CatalogBootstrapDto,
  MakeDto,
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
}
