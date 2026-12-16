import { zlibSync } from 'fflate';

export class PngEncoder {
  private readonly signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  private readonly crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
  });

  encode({ width, height, data }: { width: number; height: number; data: Uint8ClampedArray }): Uint8Array {
    const header = new Uint8Array(13);
    const fields = new DataView(header.buffer);
    fields.setUint32(0, width);
    fields.setUint32(4, height);
    header.set([8, 6, 0, 0, 0], 8);

    const stride = width * 4;
    const scanlines = new Uint8Array((stride + 1) * height);
    for (let row = 0; row < height; row++) scanlines.set(data.subarray(row * stride, (row + 1) * stride), row * (stride + 1) + 1);

    const parts = [
      new Uint8Array(this.signature),
      this.chunk('IHDR', header),
      this.chunk('IDAT', zlibSync(scanlines)),
      this.chunk('IEND', new Uint8Array()),
    ];
    const png = new Uint8Array(parts.reduce((total, part) => total + part.byteLength, 0));
    parts.reduce((offset, part) => (png.set(part, offset), offset + part.byteLength), 0);
    return png;
  }

  private chunk(type: string, body: Uint8Array): Uint8Array {
    const bytes = new Uint8Array(body.byteLength + 12);
    const data = new DataView(bytes.buffer);
    data.setUint32(0, body.byteLength);
    bytes.set(new TextEncoder().encode(type), 4);
    bytes.set(body, 8);
    data.setUint32(body.byteLength + 8, this.crc32(bytes.subarray(4, body.byteLength + 8)));
    return bytes;
  }

  private crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = this.crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
}
