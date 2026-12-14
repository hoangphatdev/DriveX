import {
  REPORT_REASON_CATEGORIES,
  REPORT_RESOLUTION_ACTIONS,
  REPORT_STATUSES,
  type ReportReasonCategory,
  type ReportResolutionAction,
  type ReportStatus,
} from '@drivex/shared';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

/** `POST /listings/:id/reports` — `BR-14`. */
export class CreateReportDto {
  @IsEnum(REPORT_REASON_CATEGORIES)
  reasonCategory!: ReportReasonCategory;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

/** `POST /reports/:id/resolve` — `BR-15`, `BR-05`. */
export class ResolveReportDto {
  @IsEnum(REPORT_RESOLUTION_ACTIONS)
  action!: ReportResolutionAction;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class ReportsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(REPORT_STATUSES)
  status: ReportStatus = 'OPEN';
}
