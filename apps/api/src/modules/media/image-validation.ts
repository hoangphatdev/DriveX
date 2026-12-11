import type { SupportedImageMime } from '@drivex/shared';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Magic-byte sniffing (`NFR-05`). The client `Content-Type` is never trusted;
 * only the decoded file signature decides the MIME type.
 */
export function sniffImageMime(buffer: Buffer): SupportedImageMime | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  if (buffer.length >= PNG_SIGNATURE.length && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return 'image/png';
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export interface ImageDimensions {
  width: number | null;
  height: number | null;
}

/** Best-effort dimension extraction; nullable because dimensions are informational. */
export function readImageDimensions(buffer: Buffer, mimeType: SupportedImageMime): ImageDimensions {
  try {
    if (mimeType === 'image/png') {
      return readPngDimensions(buffer);
    }

    if (mimeType === 'image/jpeg') {
      return readJpegDimensions(buffer);
    }

    return readWebpDimensions(buffer);
  } catch {
    return { width: null, height: null };
  }
}

function readPngDimensions(buffer: Buffer): ImageDimensions {
  if (buffer.length < 24) {
    return { width: null, height: null };
  }

  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readJpegDimensions(buffer: Buffer): ImageDimensions {
  let offset = 2;

  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = buffer[offset + 1] as number;
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }

    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2) {
      break;
    }

    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

    if (isStartOfFrame) {
      return {
        width: buffer.readUInt16BE(offset + 7),
        height: buffer.readUInt16BE(offset + 5),
      };
    }

    offset += 2 + segmentLength;
  }

  return { width: null, height: null };
}

function readWebpDimensions(buffer: Buffer): ImageDimensions {
  if (buffer.length < 30) {
    return { width: null, height: null };
  }

  const format = buffer.toString('ascii', 12, 16);

  if (format === 'VP8X') {
    return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 };
  }

  if (format === 'VP8 ') {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }

  if (format === 'VP8L') {
    const b0 = buffer[21] as number;
    const b1 = buffer[22] as number;
    const b2 = buffer[23] as number;
    const b3 = buffer[24] as number;

    return {
      width: 1 + (b0 | ((b1 & 0x3f) << 8)),
      height: 1 + (((b1 & 0xc0) >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10)),
    };
  }

  return { width: null, height: null };
}
