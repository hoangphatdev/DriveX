/** Media contracts for `POST /media/images` and `DELETE /media/images/:id` (`FR-04`, `NFR-05`). */

export const MEDIA_UPLOAD_FIELD = 'images';

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface MediaAssetDto {
  mediaId: string;
  url: string;
  mimeType: SupportedImageMime;
  sizeBytes: number;
  width: number | null;
  height: number | null;
}

export interface DeleteMediaResultDto {
  deleted: boolean;
}
