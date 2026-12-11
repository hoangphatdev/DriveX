import { sniffImageMime, readImageDimensions } from './image-validation';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==',
  'base64',
);

function buildJpeg(width: number, height: number): Buffer {
  const buffer = Buffer.alloc(20);
  buffer[0] = 0xff;
  buffer[1] = 0xd8;
  buffer[2] = 0xff;
  buffer[3] = 0xc0;
  buffer.writeUInt16BE(17, 4);
  buffer[6] = 0x08;
  buffer.writeUInt16BE(height, 7);
  buffer.writeUInt16BE(width, 9);
  return buffer;
}

function buildWebpVp8x(width: number, height: number): Buffer {
  const buffer = Buffer.alloc(30);
  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(22, 4);
  buffer.write('WEBP', 8, 'ascii');
  buffer.write('VP8X', 12, 'ascii');
  buffer.writeUInt32LE(10, 16);
  buffer.writeUIntLE(width - 1, 24, 3);
  buffer.writeUIntLE(height - 1, 27, 3);
  return buffer;
}

describe('image validation', () => {
  it('sniffs JPG, PNG, and WEBP magic bytes and rejects unknown content', () => {
    expect(sniffImageMime(buildJpeg(10, 20))).toBe('image/jpeg');
    expect(sniffImageMime(TINY_PNG)).toBe('image/png');
    expect(sniffImageMime(buildWebpVp8x(10, 20))).toBe('image/webp');
    expect(sniffImageMime(Buffer.from('not-an-image'))).toBeNull();
  });

  it('reads dimensions for PNG, JPEG, and WEBP', () => {
    expect(readImageDimensions(TINY_PNG, 'image/png')).toEqual({ width: 1, height: 1 });
    expect(readImageDimensions(buildJpeg(640, 480), 'image/jpeg')).toEqual({
      width: 640,
      height: 480,
    });
    expect(readImageDimensions(buildWebpVp8x(800, 600), 'image/webp')).toEqual({
      width: 800,
      height: 600,
    });
  });

  it('returns null dimensions instead of throwing on truncated input', () => {
    expect(readImageDimensions(Buffer.from([0xff, 0xd8]), 'image/jpeg')).toEqual({
      width: null,
      height: null,
    });
  });
});
