export interface StoredFile {
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
}

/**
 * Media persistence abstraction (`ADR-05`).
 * Only `storage_key` is stored in the database; URLs are derived at response time.
 */
export interface StorageService {
  save(buffer: Buffer, originalName: string, mimeType: string): Promise<StoredFile>;
  remove(storageKey: string): Promise<void>;
  getUrl(storageKey: string): string;
}

export const STORAGE_SERVICE = Symbol('STORAGE_SERVICE');
