import { LISTING_STATUSES, type ListingStatus } from '@drivex/shared';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class AdminListingsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(LISTING_STATUSES)
  status: ListingStatus = 'PENDING_APPROVAL';

  @IsOptional()
  @IsUUID()
  sellerId?: string;
}

export class RejectListingDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class AdminModelsQueryDto {
  @IsOptional()
  @IsUUID()
  makeId?: string;
}

export class CreateMasterItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateMasterItemDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateModelDto extends CreateMasterItemDto {
  @IsUUID()
  makeId!: string;
}

export class CreateProvinceDto extends CreateMasterItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  code!: string;
}

export class UpdateProvinceDto extends UpdateMasterItemDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code?: string;
}

export class UpdateFeeScheduleDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1)
  transferTaxRate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  licensePlateFee?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  roadMaintenanceFee?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  inspectionFee?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  civilInsuranceFee?: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  effectiveFrom?: string;
}

/** `POST /admin/kyc/:sellerId/decision` — `BR-22`. */
export class KycDecisionDto {
  @IsIn(['VERIFIED', 'REJECTED'])
  decision!: 'VERIFIED' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class AdminKycQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED'])
  status: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' = 'PENDING';
}
