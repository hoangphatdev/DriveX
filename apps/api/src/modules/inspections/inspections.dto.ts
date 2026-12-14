import { INSPECTION_RESULTS, type InspectionResult } from '@drivex/shared';
import {
  ArrayMaxSize,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

/** `POST /listings/:id/inspections` — `BR-20`. */
export class CreateInspectionDto {
  @IsUUID()
  depositId!: string;

  @IsDateString()
  scheduledAt!: string;
}

/** `POST /inspections/:id/result` — structured inspector result. */
export class SubmitInspectionResultDto {
  @IsEnum(INSPECTION_RESULTS)
  overallResult!: InspectionResult;

  @IsBoolean()
  accidentFound!: boolean;

  @IsBoolean()
  floodFound!: boolean;

  @IsBoolean()
  odoVerified!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  findings?: string;

  @IsOptional()
  @ArrayMaxSize(15)
  @IsUUID('all', { each: true })
  mediaIds?: string[];
}
