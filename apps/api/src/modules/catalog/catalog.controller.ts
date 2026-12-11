import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import type {
  BodyTypeDto,
  CatalogBootstrapDto,
  MakeSummaryDto,
  ModelDto,
  ProvinceDto,
} from '@drivex/shared';
import { Public } from '../../common/decorators/public.decorator';
import { CatalogService } from './catalog.service';

@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('catalog/bootstrap')
  bootstrap(): Promise<CatalogBootstrapDto> {
    return this.catalog.bootstrap();
  }

  @Get('makes')
  listMakes(): Promise<MakeSummaryDto[]> {
    return this.catalog.listMakes();
  }

  @Get('makes/:makeId/models')
  listModels(
    @Param('makeId', new ParseUUIDPipe()) makeId: string,
  ): Promise<ModelDto[]> {
    return this.catalog.listModels(makeId);
  }

  @Get('body-types')
  listBodyTypes(): Promise<BodyTypeDto[]> {
    return this.catalog.listBodyTypes();
  }

  @Get('provinces')
  listProvinces(): Promise<ProvinceDto[]> {
    return this.catalog.listProvinces();
  }
}
