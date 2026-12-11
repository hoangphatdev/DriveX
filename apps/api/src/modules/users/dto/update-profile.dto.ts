import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { VIETNAM_PHONE_PATTERN } from '@drivex/shared';

export class UpdateProfileDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 120)
  fullName?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Matches(VIETNAM_PHONE_PATTERN, {
    message: 'phone must be a valid Vietnamese phone number',
  })
  phone?: string;

  @IsOptional()
  @IsUUID()
  provinceId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(0, { message: 'role cannot be changed' })
  role?: never;
}
