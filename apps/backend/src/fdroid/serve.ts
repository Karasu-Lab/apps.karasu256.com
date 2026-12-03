import { AppError, ErrorCode } from 'contract';
import type { Storage } from '../lib/storage';
import { apkFileName, iconFileName } from './index-v2';
import { type FdroidRepository, INDEX_FILES } from './repository';

async function resolveKey(fdroid: FdroidRepository, name: string): Promise<string> {
  if (Object.hasOwn(INDEX_FILES, name)) {
    if (!(await fdroid.state()).prefix) await fdroid.rebuild();
    return `${(await fdroid.state()).prefix}/${name}`;
  }
  for (const { app, releases } of await fdroid.published()) {
    if (releases.length === 0) continue;
    if (app.icon && name === iconFileName(app.packageName, app.icon.sha256)) return app.icon.key;
    const release = releases.find((candidate) => name === apkFileName(app.packageName, candidate.versionCode));
    if (release) return release.apkKey;
  }
  throw new AppError(ErrorCode.NOT_FOUND);
}

export async function serveRepoFile(
  fdroid: FdroidRepository,
  storage: Storage,
  fetcher: typeof fetch,
  request: Request,
  name: string
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') throw new AppError(ErrorCode.NOT_FOUND);
  const url = storage.presignDownload(await resolveKey(fdroid, name), request.method);

  const headers = new Headers();
  for (const header of ['range', 'if-none-match', 'if-modified-since']) {
    const value = request.headers.get(header);
    if (value) headers.set(header, value);
  }
  const upstream = await fetcher(url, { method: request.method, headers });
  if (upstream.status >= 400) {
    const cause = { name, status: upstream.status, body: await upstream.text() };
    throw new AppError(upstream.status === 404 ? ErrorCode.NOT_FOUND : ErrorCode.INTERNAL, { cause });
  }

  const responseHeaders = new Headers();
  for (const header of ['content-length', 'content-range', 'content-type', 'accept-ranges', 'etag', 'last-modified']) {
    const value = upstream.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }
  if (Object.hasOwn(INDEX_FILES, name)) {
    responseHeaders.set('content-type', INDEX_FILES[name]);
    responseHeaders.set('cache-control', 'no-cache');
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}
