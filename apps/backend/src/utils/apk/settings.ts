export class ApkSettings {
  readonly zip = {
    endOfDirectorySignature: 0x06054b50,
    directoryEntrySignature: 0x02014b50,
    maxEndLength: 22 + 0xffff,
    maxDirectorySize: 16 * 1024 * 1024,
    maxEntrySize: 32 * 1024 * 1024,
  };

  readonly chunk = {
    stringPool: 0x0001,
    table: 0x0002,
    xml: 0x0003,
    resourceMap: 0x0180,
    startElement: 0x0102,
    package: 0x0200,
    type: 0x0201,
  };

  readonly value = {
    reference: 0x01,
    string: 0x03,
  };

  readonly flag = {
    utf8Pool: 0x100,
    sparseType: 0x01,
    offset16Type: 0x02,
    complexEntry: 0x0001,
    compactEntry: 0x0008,
  };

  readonly iconAttribute = 0x01010002;
  readonly defaultDensity = 160;
  readonly maxReferenceDepth = 4;
}
