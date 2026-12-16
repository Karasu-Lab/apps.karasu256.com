import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, openAsBlob, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseBadging(output) {
  const first = (pattern) => output.match(pattern)?.[1];
  const all = (pattern) => [...output.matchAll(pattern)].map((match) => match[1]);
  const optionalNumber = (value) => (value === undefined ? undefined : Number(value));
  const minSdkVersion = Number(first(/^(?:minS|s)dkVersion:'(\d+)'/m));
  return {
    packageName: first(/^package: name='([^']+)'/m),
    versionCode: Number(first(/^package: .*?versionCode='(\d+)'/m)),
    versionName: first(/^package: .*?versionName='([^']*)'/m),
    minSdkVersion,
    targetSdkVersion: Number(first(/^targetSdkVersion:'(\d+)'/m) ?? minSdkVersion),
    maxSdkVersion: optionalNumber(first(/^maxSdkVersion:'(\d+)'/m)),
    permissions: all(/^uses-permission: name='([^']+)'/gm),
    nativecode: [...(first(/^native-code: (.+)$/m) ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    name: first(/^application-label:'(.+)'$/m),
  };
}

export function parseSigner(output) {
  const digest = (algorithm) => output.match(new RegExp(`certificate ${algorithm} digest: ([0-9a-f]+)`, 'i'))?.[1];
  const sha1 = digest('SHA-1');
  const sha256 = digest('SHA-256');
  if (!sha1 || !sha256) throw new Error('Could not read the signing certificate digests');
  return { sha1, sha256 };
}

function buildTool(name, home = process.env.ANDROID_HOME) {
  if (!home) return name;
  const root = join(home, 'build-tools');
  const latest = readdirSync(root)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .at(-1);
  return join(root, latest, name);
}

const runTool = (name, args) => execFileSync(buildTool(name), args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });

async function describeFile(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return { size: statSync(path).size, sha256: hash.digest('hex') };
}

export async function deploy({ apiUrl, token, apk, icon, variant, run = runTool, request = fetch }) {
  if (apk.toLowerCase().endsWith('.aab')) throw new Error('Android App Bundles are not supported. Provide a signed APK.');

  const call = async (path, body) => {
    const response = await request(`${apiUrl.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error(`POST ${path} failed with ${response.status}: ${await response.text()}`);
    return response.json();
  };

  const put = async (upload, path) => {
    const response = await request(upload.url, { method: 'PUT', headers: upload.headers, body: await openAsBlob(path) });
    if (!response.ok) throw new Error(`Upload failed with ${response.status}`);
  };

  const manifest = parseBadging(run('aapt2', ['dump', 'badging', apk]));
  const deployment = await call('/api/deploy', {
    ...manifest,
    variant,
    signer: parseSigner(run('apksigner', ['verify', '--print-certs', apk])),
    apk: { fileName: apk.split(/[\\/]/).at(-1), ...(await describeFile(apk)) },
    icon: icon ? await describeFile(icon) : undefined,
  });

  await put(deployment.uploads.apk, apk);
  if (icon) await put(deployment.uploads.icon, icon);
  return call(`/api/deploy/${deployment.deployId}/complete`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { DEPLOY_API_URL, DEPLOY_TOKEN, DEPLOY_APK, DEPLOY_ICON, DEPLOY_VARIANT } = process.env;
  const result = await deploy({
    apiUrl: DEPLOY_API_URL,
    token: DEPLOY_TOKEN,
    apk: DEPLOY_APK,
    icon: DEPLOY_ICON || undefined,
    variant: DEPLOY_VARIANT || undefined,
  });
  console.log(`Deployed ${result.appId} as ${result.statuses.join(', ')}`);
}
