import { inflateSync } from 'fflate';
import { view } from './data-view';
import type { ApkSettings } from './settings';

export type ReadRange = (offset: number, length: number) => Promise<Uint8Array>;

type ZipEntry = { method: number; compressedSize: number; size: number; headerOffset: number };

export async function openZip({ zip }: ApkSettings, size: number, read: ReadRange) {
  if (size < 22) return null;
  const tailLength = Math.min(size, zip.maxEndLength);
  const tail = await read(size - tailLength, tailLength);
  const end = view(tail);
  let position = tail.byteLength - 22;
  while (position >= 0 && end.getUint32(position, true) !== zip.endOfDirectorySignature) position--;
  if (position < 0) return null;

  const directorySize = end.getUint32(position + 12, true);
  const directoryOffset = end.getUint32(position + 16, true);
  if (directorySize > zip.maxDirectorySize || directoryOffset + directorySize > size) return null;

  const directory = await read(directoryOffset, directorySize);
  const data = view(directory);
  const entries = new Map<string, ZipEntry>();
  for (let offset = 0; offset + 46 <= directory.byteLength && data.getUint32(offset, true) === zip.directoryEntrySignature;) {
    const nameLength = data.getUint16(offset + 28, true);
    entries.set(new TextDecoder().decode(directory.subarray(offset + 46, offset + 46 + nameLength)), {
      method: data.getUint16(offset + 10, true),
      compressedSize: data.getUint32(offset + 20, true),
      size: data.getUint32(offset + 24, true),
      headerOffset: data.getUint32(offset + 42, true),
    });
    offset += 46 + nameLength + data.getUint16(offset + 30, true) + data.getUint16(offset + 32, true);
  }

  return async (name: string): Promise<Uint8Array | null> => {
    const entry = entries.get(name);
    if (!entry || entry.size > zip.maxEntrySize || entry.compressedSize > zip.maxEntrySize) return null;
    const header = view(await read(entry.headerOffset, 30));
    const start = entry.headerOffset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
    const compressed = await read(start, entry.compressedSize);
    if (entry.method === 0) return compressed;
    return entry.method === 8 ? inflateSync(compressed, { out: new Uint8Array(entry.size) }) : null;
  };
}
