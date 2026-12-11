import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { MediaAssetDto, SupportedImageMime } from '@drivex/shared';
import {
  LISTING_RULES,
  DAY_MS,
} from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../common/storage/storage.interface';
import { readImageDimensions, sniffImageMime } from './image-validation';

export interface UploadedImage {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MAX_FILES_PER_UPLOAD = LISTING_RULES.MAX_IMAGES;
const STALE_PENDING_AGE_MS = DAY_MS;

interface ValidatedImage {
  mimeType: SupportedImageMime;
  width: number | null;
  height: number | null;
  buffer: Buffer;
  originalName: string;
  sizeBytes: number;
}

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async upload(ownerId: string, files: UploadedImage[] | undefined): Promise<MediaAssetDto[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'At least one image file is required.',
        details: [{ field: 'images', message: 'Attach 1 to 15 image files.' }],
      });
    }

    if (files.length > MAX_FILES_PER_UPLOAD) {
      throw new UnprocessableEntityException({
        code: 'TOO_MANY_FILES',
        message: `A maximum of ${MAX_FILES_PER_UPLOAD} files can be uploaded at once.`,
      });
    }

    const validated = files.map((file) => this.validate(file));
    const created: MediaAssetDto[] = [];
    const savedKeys: string[] = [];

    try {
      for (const image of validated) {
        const stored = await this.storage.save(
          image.buffer,
          image.originalName,
          image.mimeType,
        );
        savedKeys.push(stored.storageKey);

        const asset = await this.prisma.mediaAsset.create({
          data: {
            ownerId,
            storageKey: stored.storageKey,
            mimeType: image.mimeType,
            sizeBytes: image.sizeBytes,
            width: image.width,
            height: image.height,
          },
        });

        created.push({
          mediaId: asset.id,
          url: this.storage.getUrl(asset.storageKey),
          mimeType: image.mimeType,
          sizeBytes: asset.sizeBytes,
          width: asset.width,
          height: asset.height,
        });
      }
    } catch (error) {
      await Promise.all(savedKeys.map((key) => this.storage.remove(key)));
      throw error;
    }

    await this.cleanupStaleAssets(ownerId);

    return created;
  }

  async remove(ownerId: string, mediaId: string): Promise<{ deleted: boolean }> {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: mediaId } });

    if (!asset) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Media asset was not found.',
      });
    }

    if (asset.ownerId !== ownerId) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'You do not own this media asset.',
      });
    }

    if (asset.status === 'ATTACHED') {
      throw new ConflictException({
        code: 'MEDIA_ALREADY_ATTACHED',
        message: 'Attached media cannot be deleted.',
      });
    }

    await this.prisma.mediaAsset.delete({ where: { id: asset.id } });
    await this.storage.remove(asset.storageKey);

    return { deleted: true };
  }

  private validate(file: UploadedImage): ValidatedImage {
    if (file.size > LISTING_RULES.MAX_IMAGE_BYTES) {
      throw new UnprocessableEntityException({
        code: 'FILE_TOO_LARGE',
        message: `Each image must be ${LISTING_RULES.MAX_IMAGE_BYTES / (1024 * 1024)} MB or smaller.`,
      });
    }

    const mimeType = sniffImageMime(file.buffer);

    if (!mimeType) {
      throw new UnprocessableEntityException({
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Only JPG, PNG, and WEBP images are accepted.',
      });
    }

    const { width, height } = readImageDimensions(file.buffer, mimeType);

    return {
      mimeType,
      width,
      height,
      buffer: file.buffer,
      originalName: file.originalname,
      sizeBytes: file.size,
    };
  }

  /**
   * Opportunistic orphan cleanup: `PENDING` assets older than 24h are removed
   * (`database-schema` §4.9). A dedicated infrastructure job can replace this.
   */
  private async cleanupStaleAssets(ownerId: string): Promise<void> {
    const cutoff = new Date(Date.now() - STALE_PENDING_AGE_MS);
    const stale = await this.prisma.mediaAsset.findMany({
      where: { ownerId, status: 'PENDING', createdAt: { lt: cutoff } },
      select: { id: true, storageKey: true },
    });

    if (stale.length === 0) {
      return;
    }

    await this.prisma.mediaAsset.deleteMany({
      where: { id: { in: stale.map((asset) => asset.id) } },
    });
    await Promise.all(stale.map((asset) => this.storage.remove(asset.storageKey)));
  }
}
