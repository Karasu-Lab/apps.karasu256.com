import decodeWebp, { init as initWebp } from '@jsquash/webp/decode';
import { iconReference } from './manifest';
import { PngEncoder } from './png';
import { resourceFiles } from './resources';
import { ApkSettings } from './settings';
import { openZip, type ReadRange } from './zip';

export class ApkIconExtractor {
  private readonly settings = new ApkSettings();
  private readonly png = new PngEncoder();

  constructor(private readonly webpDecoder: WebAssembly.Module) {}

  async extract(size: number, read: ReadRange): Promise<Uint8Array | null> {
    const entry = await openZip(this.settings, size, read);
    if (!entry) return null;
    const manifest = await entry('AndroidManifest.xml');
    const table = await entry('resources.arsc');
    if (!manifest || !table) return null;
    const id = iconReference(this.settings, manifest);
    if (id === null) return null;

    const [best] = resourceFiles(this.settings, table, id)
      .filter((file) => /\.(png|webp)$/.test(file.path))
      .sort((a, b) => b.density - a.density);
    const image = best && (await entry(best.path));
    if (!image) return null;
    if (best.path.endsWith('.png')) return image;

    await initWebp(this.webpDecoder);
    return this.png.encode(await decodeWebp(new Uint8Array(image).buffer));
  }
}
