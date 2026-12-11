/** Catalog contracts for `GET /api/v1/catalog/bootstrap` (`FR-04`, `FR-06`, `FR-12`). */

export interface ModelDto {
  id: string;
  name: string;
  slug: string;
  makeId: string;
}

export interface MakeDto {
  id: string;
  name: string;
  slug: string;
  models: ModelDto[];
}

export interface BodyTypeDto {
  id: string;
  name: string;
  slug: string;
}

export interface ProvinceDto {
  id: string;
  code: string;
  name: string;
  slug: string;
}

export interface CatalogBootstrapDto {
  makes: MakeDto[];
  bodyTypes: BodyTypeDto[];
  provinces: ProvinceDto[];
}
