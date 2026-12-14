import { CHAT_RULES } from '@drivex/shared';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateThreadDto {
  @IsUUID()
  listingId!: string;
}

export class SendMessageDto {
  @IsUUID()
  threadId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(CHAT_RULES.MAX_BODY_LENGTH)
  body!: string;
}
