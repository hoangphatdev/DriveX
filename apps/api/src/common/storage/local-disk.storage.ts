import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import type { StorageService, StoredFile } from './storage.interface';

const SAFE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

@Injectable()
export class LocalDiskStorage implements StorageService {
  private readonly logger = new Logger(LocalDiskStorage.name);
  private readonly root = resolve(process.cwd(), process.env.UPLOAD_DIR ?? './uploads');
  private readonly publicBaseUrl = process.env.PUBLIC_UPLOAD_BASE_URL ?? '/uploads';

  async save(buffer: Buffer, originalName: string, mimeType: string): Promise<StoredFile> {
    const extension = SAFE_EXTENSIONS[mimeType] ?? extname(originalName).toLowerCase();
    const storageKey = `${randomUUID()}${extension}`;
    const target = resolve(this.root, storageKey);

    await mkdir(this.root, { recursive: true });
    await writeFile(target, buffer, { flag: 'wx' });

    return { storageKey, mimeType, sizeBytes: buffer.byteLength };
  }

  async remove(storageKey: string): Promise<void> {
    try {
      await unlink(resolve(this.root, storageKey));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        this.logger.warn(`Failed to remove storage key ${storageKey}`);
      }
    }
  }

  getUrl(storageKey: string): string {
    return `${this.publicBaseUrl}/${storageKey}`;
  }
}
