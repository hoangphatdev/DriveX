import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  FUEL_TYPES,
  LISTING_STATUSES,
  TRANSMISSIONS,
  type FuelType,
  type ListingStatus,
  type Transmission,
} from '@drivex/shared';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const trimOrNull = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() || null : value;

export class ListingImageInputDto {
  @IsUUID()
  mediaId!: string;

  @IsInt()
  @Min(0)
  @Max(14)
  sortOrder!: number;

  @IsBoolean()
  isPrimary!: boolean;
}

export class CreateListingDto {
  @Transform(trim)
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(4000)
  description?: string | null;

  @IsUUID()
  makeId!: string;

  @IsUUID()
  modelId!: string;

  @IsUUID()
  bodyTypeId!: string;

  @IsUUID()
  provinceId!: string;

  @IsInt()
  @Min(1990)
  @Max(2100)
  manufacturingYear!: number;

  @IsInt()
  @Min(0)
  mileageOdo!: number;

  @IsIn(TRANSMISSIONS)
  transmission!: Transmission;

  @IsIn(FUEL_TYPES)
  fuelType!: FuelType;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(50)
  exteriorColor?: string | null;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(100)
  origin?: string | null;

  @IsInt()
  @Min(1)
  askingPrice!: number;

  @Transform(trim)
  @IsString()
  @Length(1, 2000)
  legalStatus!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => ListingImageInputDto)
  images?: ListingImageInputDto[];

  @IsIn(['DRAFT', 'SUBMIT'])
  mode!: 'DRAFT' | 'SUBMIT';
}

export class UpdateListingDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 200)
  title?: string;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(4000)
  description?: string | null;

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
  @IsInt()
  @Min(1990)
  @Max(2100)
  manufacturingYear?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  mileageOdo?: number;

  @IsOptional()
  @IsIn(TRANSMISSIONS)
  transmission?: Transmission;

  @IsOptional()
  @IsIn(FUEL_TYPES)
  fuelType?: FuelType;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(50)
  exteriorColor?: string | null;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(100)
  origin?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  askingPrice?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 2000)
  legalStatus?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => ListingImageInputDto)
  images?: ListingImageInputDto[];
}

export class MarkSoldDto {
  @IsOptional()
  @IsBoolean()
  confirm?: boolean;
}

export class SellerListingQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(LISTING_STATUSES)
  status?: ListingStatus;
}
