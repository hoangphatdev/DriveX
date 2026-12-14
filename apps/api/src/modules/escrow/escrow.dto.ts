import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { IsIn } from 'class-validator';
import { DEPOSIT_STATUSES, type DepositStatus } from '@drivex/shared';

/** `POST /listings/:id/deposits` — `BR-18`. */
export class CreateDepositDto {
  @IsString()
  @MinLength(1)
  @MaxLength(512)
  paymentToken!: string;

  @IsUUID()
  idempotencyKey!: string;
}

/** `POST /deposits/:id/refund` — `BR-19`. */
export class RefundDepositDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class DepositsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(DEPOSIT_STATUSES)
  status?: DepositStatus;
}

export class AdminEscrowQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(DEPOSIT_STATUSES)
  status: DepositStatus = 'HELD';
}
