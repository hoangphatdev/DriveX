import {
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { DeleteMediaResultDto, MediaAssetDto } from '@drivex/shared';
import { LISTING_RULES } from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/request';
import { MediaService, type UploadedImage } from './media.service';

const UPLOAD_RATE_LIMIT = Number(process.env.UPLOAD_RATE_LIMIT ?? 30);

@Controller('media')
@Roles('INDIVIDUAL_SELLER', 'DEALER')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('images')
  @Throttle({ default: { limit: UPLOAD_RATE_LIMIT, ttl: 60_000 } })
  @UseInterceptors(
    FilesInterceptor('images', LISTING_RULES.MAX_IMAGES, {
      limits: {
        fileSize: LISTING_RULES.MAX_IMAGE_BYTES,
        files: LISTING_RULES.MAX_IMAGES,
      },
    }),
  )
  upload(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFiles() files: UploadedImage[] | undefined,
  ): Promise<MediaAssetDto[]> {
    return this.media.upload(user.sub, files);
  }

  @Delete('images/:id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) mediaId: string,
  ): Promise<DeleteMediaResultDto> {
    return this.media.remove(user.sub, mediaId);
  }
}
