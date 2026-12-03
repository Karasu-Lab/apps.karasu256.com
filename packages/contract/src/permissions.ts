export const METHOD_BITS = {
  GET: 1,
  POST: 2,
  PUT: 4,
  PATCH: 8,
  DELETE: 16,
} as const;

export type Method = keyof typeof METHOD_BITS;

export const METHODS = Object.keys(METHOD_BITS) as Method[];

export function encodeMethods(methods: Iterable<Method>): number {
  let mask = 0;
  for (const method of methods) mask |= METHOD_BITS[method];
  return mask;
}

export function decodeMethods(mask: number): Method[] {
  return METHODS.filter((method) => (mask & METHOD_BITS[method]) !== 0);
}

export function allowsMethod(mask: number, method: string): boolean {
  const bit = METHOD_BITS[(method === 'HEAD' ? 'GET' : method) as Method];
  return bit !== undefined && (mask & bit) !== 0;
}
