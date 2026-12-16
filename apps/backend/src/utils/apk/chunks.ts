import { view } from './data-view';
import type { ApkSettings } from './settings';

export type Chunk = { type: number; headerSize: number; start: number; size: number };

export function* chunks(bytes: Uint8Array, start: number, end: number): Generator<Chunk> {
  const data = view(bytes);
  for (let offset = start; offset + 8 <= end;) {
    const size = data.getUint32(offset + 4, true);
    if (size < 8 || offset + size > end) return;
    yield { type: data.getUint16(offset, true), headerSize: data.getUint16(offset + 2, true), start: offset, size };
    offset += size;
  }
}

export function stringPool({ flag }: ApkSettings, bytes: Uint8Array, chunk: Chunk): (index: number) => string | undefined {
  const data = view(bytes);
  const count = data.getUint32(chunk.start + 8, true);
  const utf8 = (data.getUint32(chunk.start + 16, true) & flag.utf8Pool) !== 0;
  const stringsStart = chunk.start + data.getUint32(chunk.start + 20, true);

  return (index) => {
    if (index >= count) return undefined;
    let offset = stringsStart + data.getUint32(chunk.start + chunk.headerSize + index * 4, true);
    if (utf8) {
      offset += bytes[offset] & 0x80 ? 2 : 1;
      let length = bytes[offset++];
      if (length & 0x80) length = ((length & 0x7f) << 8) | bytes[offset++];
      return new TextDecoder().decode(bytes.subarray(offset, offset + length));
    }
    let length = data.getUint16(offset, true);
    offset += 2;
    if (length & 0x8000) {
      length = ((length & 0x7fff) << 16) | data.getUint16(offset, true);
      offset += 2;
    }
    return new TextDecoder('utf-16le').decode(bytes.subarray(offset, offset + length * 2));
  };
}
