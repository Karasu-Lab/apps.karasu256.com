import { type Chunk, chunks, stringPool } from './chunks';
import { view } from './data-view';
import type { ApkSettings } from './settings';

export type ResourceFile = { path: string; density: number };

function entryOffset({ flag }: ApkSettings, data: DataView, chunk: Chunk, entry: number): number | null {
  const flags = data.getUint8(chunk.start + 9);
  const count = data.getUint32(chunk.start + 12, true);
  const offsets = chunk.start + chunk.headerSize;

  if (flags & flag.sparseType) {
    for (let index = 0; index < count; index++) {
      if (data.getUint16(offsets + index * 4, true) === entry) return data.getUint16(offsets + index * 4 + 2, true) * 4;
    }
    return null;
  }
  if (entry >= count) return null;
  if (flags & flag.offset16Type) {
    const offset = data.getUint16(offsets + entry * 2, true);
    return offset === 0xffff ? null : offset * 4;
  }
  const offset = data.getUint32(offsets + entry * 4, true);
  return offset === 0xffffffff ? null : offset;
}

function entryValue({ flag }: ApkSettings, data: DataView, position: number): { type: number; value: number } | null {
  const size = data.getUint16(position, true);
  const flags = data.getUint16(position + 2, true);
  if (flags & flag.compactEntry) return { type: flags >> 8, value: data.getUint32(position + 4, true) };
  if (flags & flag.complexEntry) return null;
  return { type: data.getUint8(position + size + 3), value: data.getUint32(position + size + 4, true) };
}

export function resourceFiles(settings: ApkSettings, table: Uint8Array, id: number, depth = 0): ResourceFile[] {
  const data = view(table);
  if (depth > settings.maxReferenceDepth || table.byteLength < 12 || data.getUint16(0, true) !== settings.chunk.table) return [];

  let strings: ReturnType<typeof stringPool> = () => undefined;
  const files: ResourceFile[] = [];
  for (const chunk of chunks(table, data.getUint16(2, true), table.byteLength)) {
    if (chunk.type === settings.chunk.stringPool) strings = stringPool(settings, table, chunk);
    if (chunk.type !== settings.chunk.package || data.getUint32(chunk.start + 8, true) !== id >>> 24) continue;

    for (const type of chunks(table, chunk.start + chunk.headerSize, chunk.start + chunk.size)) {
      if (type.type !== settings.chunk.type || data.getUint8(type.start + 8) !== ((id >>> 16) & 0xff)) continue;
      const offset = entryOffset(settings, data, type, id & 0xffff);
      if (offset === null) continue;
      const entry = entryValue(settings, data, type.start + data.getUint32(type.start + 16, true) + offset);
      if (!entry) continue;

      if (entry.type === settings.value.reference) files.push(...resourceFiles(settings, table, entry.value, depth + 1));
      const path = entry.type === settings.value.string ? strings(entry.value) : undefined;
      if (path) files.push({ path, density: data.getUint16(type.start + 34, true) || settings.defaultDensity });
    }
  }
  return files;
}
