import { Controller, Get } from '@nestjs/common';
import type { CatalogBootstrapDto } from '@drivex/shared';
import { Public } from '../../common/decorators/public.decorator';
import { CatalogService } from './catalog.service';

@Public()
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('bootstrap')
  bootstrap(): Promise<CatalogBootstrapDto> {
    return this.catalog.bootstrap();
  }
}
