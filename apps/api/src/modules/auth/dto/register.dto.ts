import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { VIETNAM_PHONE_PATTERN } from '@drivex/shared';

export const REGISTRATION_ROLES = ['BUYER', 'INDIVIDUAL_SELLER', 'DEALER'] as const;
export type RegistrationRole = (typeof REGISTRATION_ROLES)[number];

export class SellerRegistrationDto {
  @IsOptional()
  @IsIn(['INDIVIDUAL', 'DEALERSHIP'])
  sellerType?: 'INDIVIDUAL' | 'DEALERSHIP';

  @IsOptional()
  @IsString()
  @MaxLength(160)
  showroomName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  showroomAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string;
}

export class RegisterDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 120)
  fullName!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Matches(VIETNAM_PHONE_PATTERN, {
    message: 'phone must be a valid Vietnamese phone number',
  })
  phone!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @IsIn(REGISTRATION_ROLES)
  role!: RegistrationRole;

  @IsOptional()
  @IsUUID()
  provinceId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SellerRegistrationDto)
  seller?: SellerRegistrationDto;
}
