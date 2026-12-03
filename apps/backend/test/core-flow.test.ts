import { unzipSync } from 'fflate';
import { beforeAll, describe, expect, it } from 'vitest';
import { bytes, createHarness, deployBody, type Harness, onboard, PACKAGE, sha256, SIGNER } from './fakes';

describe('core experience', () => {
  let harness: Harness;
  let cookie: string;
  let secret: string;
  let deployed: any;
  const apk = bytes('apk-1');

  beforeAll(() => {
    harness = createHarness();
  });

  it('1. signs in through OpenID Connect', async () => {
    cookie = await harness.signIn('alice');
    expect(cookie).toContain('test.session_token=');
  });

  it('2. stores the profile and issues a session', async () => {
    expect(await harness.json('/api/me', { cookie })).toMatchObject({ name: 'User alice', email: 'alice@example.com' });
    expect((await harness.request('/api/me')).status).toBe(401);
  });

  it('3. issues a deploy token whose secret is shown once', async () => {
    const created = await harness.json('/api/tokens', { method: 'POST', cookie, body: { name: 'ci', permissions: { deploy: ['POST'] } } });
    secret = created.secret;
    expect(created.token).toMatchObject({ permissions: { deploy: ['POST'] }, prefix: secret.slice(0, 8) });
    expect(JSON.stringify(await harness.json('/api/tokens', { cookie }))).not.toContain(secret);
    await harness.json('/api/signing', { method: 'POST', cookie, body: { packageName: PACKAGE, ...SIGNER } });
  });

  it('4. returns a presigned PUT URL', async () => {
    deployed = await harness.json('/api/deploy', { method: 'POST', token: secret, body: deployBody(1, apk) });
    expect(deployed.uploads.apk.url).toContain('X-Amz-Signature=');
    expect(deployed.uploads.apk.url).toContain('x-amz-checksum-sha256');
  });

  it('5. verifies the uploaded object on completion', async () => {
    const path = `/api/deploy/${deployed.deployId}/complete`;
    expect((await harness.request(path, { method: 'POST', token: secret })).status).toBe(422);
    const put = await harness.storage.fetch(deployed.uploads.apk.url, { method: 'PUT', headers: deployed.uploads.apk.headers, body: apk });
    expect(put.status).toBe(200);
    expect(await harness.json(path, { method: 'POST', token: secret })).toMatchObject({ statuses: ['PRIVATE', 'DRAFT'] });
    expect(await harness.json(path, { method: 'POST', token: secret })).toMatchObject({ statuses: ['PRIVATE', 'DRAFT'] });
  });

  it('6. lists the app as a draft without distributing it', async () => {
    expect(await harness.json('/api/apps', { cookie })).toMatchObject([{ packageName: PACKAGE, statuses: ['PRIVATE', 'DRAFT'] }]);
    expect((await harness.request(`/fdroid/repo/${PACKAGE}_1.apk`)).status).toBe(404);
    expect((await harness.json('/fdroid/repo/index-v2.json')).packages).toEqual({});
  });

  it('7. publishes the app into the signed repository', async () => {
    expect(await harness.json(`/api/apps/${deployed.appId}/publish`, { method: 'POST', cookie })).toEqual({ statuses: ['PUBLISHED'] });

    const indexBytes = new Uint8Array(await (await harness.request('/fdroid/repo/index-v2.json')).arrayBuffer());
    const index = JSON.parse(new TextDecoder().decode(indexBytes));
    expect(index.repo.address).toBe('https://app.example.com/fdroid/repo');
    expect(index.packages[PACKAGE].versions[sha256(apk)]).toMatchObject({
      file: { name: `/${PACKAGE}_1.apk`, sha256: sha256(apk), size: apk.byteLength },
      manifest: { versionCode: 1, signer: { sha256: [SIGNER.sha256] }, usesSdk: { minSdkVersion: 24, targetSdkVersion: 35 } },
    });

    const entry = await harness.json('/fdroid/repo/entry.json');
    expect(entry.index).toEqual({ name: '/index-v2.json', sha256: sha256(indexBytes), size: indexBytes.byteLength, numPackages: 1 });

    const jar = unzipSync(new Uint8Array(await (await harness.request('/fdroid/repo/entry.jar')).arrayBuffer()));
    expect(Object.keys(jar).sort()).toEqual(['META-INF/MANIFEST.MF', 'META-INF/REPO.RSA', 'META-INF/REPO.SF', 'entry.json']);
    expect(JSON.parse(new TextDecoder().decode(jar['entry.json']))).toEqual(entry);

    const download = await harness.request(`/fdroid/repo/${PACKAGE}_1.apk`);
    expect(new Uint8Array(await download.arrayBuffer())).toEqual(apk);
    const partial = await harness.request(`/fdroid/repo/${PACKAGE}_1.apk`, { headers: { range: 'bytes=0-2' } });
    expect(partial.status).toBe(206);
    expect(await partial.text()).toBe('apk');

    const info = await harness.json('/api/repo', { cookie });
    expect(info.addUrl).toBe(`${info.address}?fingerprint=${info.fingerprint}`);
  });

  it('runs all steps from a clean state', async () => {
    const fresh = createHarness();
    const user = await onboard(fresh, 'carol');
    const result = await fresh.json('/api/deploy', { method: 'POST', token: user.secret, body: deployBody(3) });
    await fresh.storage.fetch(result.uploads.apk.url, { method: 'PUT', headers: result.uploads.apk.headers, body: bytes('apk-3') });
    await fresh.json(`/api/deploy/${result.deployId}/complete`, { method: 'POST', token: user.secret });
    await fresh.json(`/api/apps/${result.appId}/publish`, { method: 'POST', cookie: user.cookie });
    expect(await (await fresh.request(`/fdroid/repo/${PACKAGE}_3.apk`)).text()).toBe('apk-3');
  });
});
