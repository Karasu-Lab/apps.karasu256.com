export function isAppBundle(body: unknown): boolean {
  const input = body as { aab?: unknown; apk?: { fileName?: unknown } } | null;
  if (input?.aab !== undefined) return true;
  return typeof input?.apk?.fileName === 'string' && input.apk.fileName.toLowerCase().endsWith('.aab');
}
