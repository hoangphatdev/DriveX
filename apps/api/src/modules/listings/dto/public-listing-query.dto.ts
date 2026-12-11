import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import {
  FUEL_TYPES,
  LISTING_SORT_OPTIONS,
  TRANSMISSIONS,
  type FuelType,
  type ListingSort,
  type Transmission,
} from '@drivex/shared';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Express yields a string for one value and an array for repeats. */
const toArray = ({ value }: { value: unknown }): unknown => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return Array.isArray(value) ? value : [value];
};

/** `GET /listings` query contract (`api-spec` §3.4). */
export class PublicListingQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  keyword?: string;

  @IsOptional()
  @IsUUID()
  makeId?: string;

  @IsOptional()
  @IsUUID()
  modelId?: string;

  @IsOptional()
  @IsUUID()
  bodyTypeId?: string;

  @IsOptional()
  @IsUUID()
  provinceId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1990)
  minYear?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1990)
  maxYear?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxOdo?: number;

  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsIn(TRANSMISSIONS, { each: true })
  transmission?: Transmission[];

  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsIn(FUEL_TYPES, { each: true })
  fuelType?: FuelType[];

  @IsOptional()
  @IsIn(LISTING_SORT_OPTIONS)
  sort: ListingSort = 'newest';
}

export class OnRoadCostQueryDto {
  @IsUUID('4')
  provinceId!: string;
}
