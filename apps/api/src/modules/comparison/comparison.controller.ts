import { Controller, Get, Query } from '@nestjs/common';
import type { ComparisonResultDto } from '@drivex/shared';
import { Public } from '../../common/decorators/public.decorator';
import { ComparisonService } from './comparison.service';

@Public()
@Controller()
export class ComparisonController {
  constructor(private readonly comparison: ComparisonService) {}

  /** `GET /comparisons?listingIds=...&provinceId=...` — endpoint #57. */
  @Get('comparisons')
  compare(
    @Query('listingIds') listingIds?: string | string[],
    @Query('provinceId') provinceId?: string,
  ): Promise<ComparisonResultDto> {
    const ids = listingIds === undefined ? [] : Array.isArray(listingIds) ? listingIds : [listingIds];
    return this.comparison.compare(ids, provinceId ?? '');
  }
}
