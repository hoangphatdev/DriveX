import {
  APPOINTMENT_SLOTS,
  APPOINTMENT_STATUSES,
  type AppointmentSlot,
  type AppointmentStatus,
} from '@drivex/shared';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class CreateAppointmentDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  scheduledDate!: string;

  @IsIn(APPOINTMENT_SLOTS)
  timeSlot!: AppointmentSlot;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  buyerName!: string;

  @IsString()
  @IsNotEmpty()
  buyerPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class BuyerAppointmentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(APPOINTMENT_STATUSES)
  status?: AppointmentStatus;
}

export class SellerAppointmentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(APPOINTMENT_STATUSES)
  status?: AppointmentStatus;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;
}

export class DeclineAppointmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
