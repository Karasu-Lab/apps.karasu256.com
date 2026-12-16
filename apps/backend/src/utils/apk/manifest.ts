import { chunks, stringPool } from './chunks';
import { view } from './data-view';
import type { ApkSettings } from './settings';

export function iconReference(settings: ApkSettings, manifest: Uint8Array): number | null {
  const data = view(manifest);
  if (manifest.byteLength < 8 || data.getUint16(0, true) !== settings.chunk.xml) return null;

  let strings: ReturnType<typeof stringPool> = () => undefined;
  let attributeIds: number[] = [];
  for (const chunk of chunks(manifest, data.getUint16(2, true), manifest.byteLength)) {
    if (chunk.type === settings.chunk.stringPool) strings = stringPool(settings, manifest, chunk);
    if (chunk.type === settings.chunk.resourceMap) {
      attributeIds = Array.from({ length: (chunk.size - chunk.headerSize) / 4 }, (_, index) =>
        data.getUint32(chunk.start + chunk.headerSize + index * 4, true)
      );
    }
    if (chunk.type !== settings.chunk.startElement) continue;

    const element = chunk.start + chunk.headerSize;
    if (strings(data.getUint32(element + 4, true)) !== 'application') continue;

    const attributeSize = data.getUint16(element + 10, true);
    for (let index = 0; index < data.getUint16(element + 12, true); index++) {
      const attribute = element + data.getUint16(element + 8, true) + index * attributeSize;
      if (attributeIds[data.getUint32(attribute + 4, true)] !== settings.iconAttribute) continue;
      return data.getUint8(attribute + 15) === settings.value.reference ? data.getUint32(attribute + 16, true) : null;
    }
    return null;
  }
  return null;
}
