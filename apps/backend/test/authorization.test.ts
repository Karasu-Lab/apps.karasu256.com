import { SigningMismatchError, SigningNotRegisteredError } from 'contract';
import { beforeEach, describe, expect, it } from 'vitest';
import { bytes, createHarness, deployBody, type Harness, onboard, PACKAGE, sha256, SIGNER, upload } from './fakes';

describe('authorization', () => {
  let harness: Harness;
  let alice: Awaited<ReturnType<typeof onboard>>;
  let bob: Awaited<ReturnType<typeof onboard>>;
  let appId: string;
  let releaseId: string;

  beforeEach(async () => {
    harness = createHarness();
    alice = await onboard(harness, 'alice');
    bob = await onboard(harness, 'bob', 'com.example.bob');
    ({ appId, releaseId } = await upload(harness, alice.secret, 1));
  });

  const resourceRequests = (): [string, string, unknown?][] => [
    ['GET', `/api/apps/${appId}`],
    ['PATCH', `/api/apps/${appId}`, { localized: { ja: { name: 'x' } } }],
    ['DELETE', `/api/apps/${appId}`],
    ['POST', `/api/apps/${appId}/publish`],
    ['POST', `/api/apps/${appId}/unpublish`],
    ['GET', `/api/apps/${appId}/files`],
    ['GET', `/api/apps/${appId}/files/${releaseId}`],
    ['DELETE', `/api/apps/${appId}/files/${releaseId}`],
    ['PUT', `/api/apps/${appId}/icon`, { size: 4, sha256: sha256(bytes('icon')) }],
    ['POST', `/api/apps/${appId}/icon/complete`],
  ];

  const snapshot = async () => ({
    app: await harness.json(`/api/apps/${appId}`, { cookie: alice.cookie }),
    objects: [...harness.storage.objects.keys()].filter((key) => key.startsWith('apps/')),
  });

  it('lets the owner change, publish, manage files and delete', async () => {
    const { cookie } = alice;
    await harness.json(`/api/apps/${appId}`, { method: 'PATCH', cookie, body: { localized: { ja: { name: 'アプリ' } } } });
    await harness.json(`/api/apps/${appId}/publish`, { method: 'POST', cookie });
    await harness.json(`/api/apps/${appId}/unpublish`, { method: 'POST', cookie });

    const icon = bytes('icon');
    const prepared = await harness.json(`/api/apps/${appId}/icon`, { method: 'PUT', cookie, body: { size: icon.byteLength, sha256: sha256(icon) } });
    await harness.storage.fetch(prepared.url, { method: 'PUT', headers: prepared.headers, body: icon });
    await harness.json(`/api/apps/${appId}/icon/complete`, { method: 'POST', cookie });

    const files = await harness.json(`/api/apps/${appId}/files`, { cookie });
    expect(files.map((file: any) => file.type).sort()).toEqual(['apk', 'icon']);
    const { url } = await harness.json(`/api/apps/${appId}/files/${releaseId}`, { cookie });
    expect(await (await harness.storage.fetch(url)).text()).toBe('apk-1');
    await harness.json(`/api/apps/${appId}/files/icon`, { method: 'DELETE', cookie });
    await harness.json(`/api/apps/${appId}`, { method: 'DELETE', cookie });
  });

  it('hides resources from another user without changing them', async () => {
    const before = await snapshot();
    for (const [method, path, body] of resourceRequests()) {
      const response = await harness.request(path, { method, body, cookie: bob.cookie });
      expect(response.status, `${method} ${path}`).toBe(404);
      expect(await response.text()).not.toContain('X-Amz-Signature');
    }
    expect(await snapshot()).toEqual(before);
  });

  it("rejects another user's deploy token for the package and the release", async () => {
    const pending = await harness.json('/api/deploy', { method: 'POST', token: alice.secret, body: deployBody(2) });
    const before = await snapshot();
    for (const response of [
      await harness.request('/api/deploy', { method: 'POST', token: bob.secret, body: deployBody(3) }),
      await harness.request(`/api/deploy/${pending.deployId}/complete`, { method: 'POST', token: bob.secret }),
    ]) {
      expect(response.status).toBe(404);
      expect(await response.text()).not.toContain('X-Amz-Signature');
    }
    expect(await snapshot()).toEqual(before);
  });

  it('requires the same token to complete a deployment', async () => {
    const pending = await harness.json('/api/deploy', { method: 'POST', token: alice.secret, body: deployBody(2) });
    const other = await harness.json('/api/tokens', {
      method: 'POST',
      cookie: alice.cookie,
      body: { name: 'other', permissions: { deploy: ['POST'] } },
    });
    const response = await harness.request(`/api/deploy/${pending.deployId}/complete`, { method: 'POST', token: other.secret });
    expect(response.status).toBe(404);
  });

  it('rejects anonymous, invalid and revoked credentials', async () => {
    const before = await snapshot();
    for (const [method, path, body] of resourceRequests()) {
      expect((await harness.request(path, { method, body })).status, `${method} ${path}`).toBe(401);
      expect((await harness.request(path, { method, body, token: alice.secret })).status).toBe(403);
    }
    expect((await harness.request('/api/deploy', { method: 'POST', body: deployBody(2) })).status).toBe(401);
    expect((await harness.request('/api/deploy', { method: 'POST', token: 'dt_invalid', body: deployBody(2) })).status).toBe(401);
    await harness.json(`/api/tokens/${alice.tokenId}`, { method: 'DELETE', cookie: alice.cookie });
    expect((await harness.request('/api/deploy', { method: 'POST', token: alice.secret, body: deployBody(2) })).status).toBe(401);
    expect(await snapshot()).toEqual(before);
  });

  it('rejects session mutations from a foreign origin', async () => {
    const response = await harness.request(`/api/apps/${appId}`, {
      method: 'DELETE',
      cookie: alice.cookie,
      headers: { origin: 'https://evil.example.net' },
    });
    expect(response.status).toBe(403);
  });

  it("does not expose or let others remove another user's records", async () => {
    expect(await harness.json('/api/apps', { cookie: bob.cookie })).toEqual([]);
    const tokens = await harness.json('/api/tokens', { cookie: bob.cookie });
    expect(tokens.map((token: any) => token.id)).toEqual([bob.tokenId]);
    expect((await harness.request(`/api/tokens/${alice.tokenId}`, { method: 'DELETE', cookie: bob.cookie })).status).toBe(404);
    const [fingerprint] = await harness.json('/api/signing', { cookie: alice.cookie });
    expect((await harness.request(`/api/signing/${fingerprint.packageName}`, { method: 'DELETE', cookie: bob.cookie })).status).toBe(404);
    expect(await harness.json('/api/signing', { cookie: alice.cookie })).toHaveLength(1);
  });

  it('requires the permission bit of the request method', async () => {
    const readOnly = await harness.json('/api/tokens', {
      method: 'POST',
      cookie: alice.cookie,
      body: { name: 'read', permissions: { apps: ['GET'] } },
    });
    const response = await harness.request('/api/deploy', { method: 'POST', token: readOnly.secret, body: deployBody(2) });
    expect(response.status).toBe(403);
  });

  it('rejects app bundles, unregistered signers and mismatching uploads', async () => {
    const send = (body: unknown) => harness.request('/api/deploy', { method: 'POST', token: alice.secret, body });
    const bundle = await send({ ...deployBody(2), apk: { fileName: 'app.aab', size: 1, sha256: 'c'.repeat(64) } });
    expect(bundle.status).toBe(415);
    expect((await send({ ...deployBody(2), aab: {} })).status).toBe(415);

    const unknownSigner = await send({ ...deployBody(2), signer: { ...SIGNER, sha256: 'd'.repeat(64) } });
    expect([unknownSigner.status, ((await unknownSigner.json()) as any).error]).toEqual([409, new SigningMismatchError().code]);
    const unregistered = await send(deployBody(2, bytes('apk-2'), 'com.example.other'));
    expect([unregistered.status, ((await unregistered.json()) as any).error]).toEqual([409, new SigningNotRegisteredError().code]);

    const deployed = (await (await send(deployBody(2))).json()) as any;
    const tampered = await harness.storage.fetch(deployed.uploads.apk.url, {
      method: 'PUT',
      headers: deployed.uploads.apk.headers,
      body: bytes('apk-X'),
    });
    expect(tampered.status).toBe(400);
    const key = decodeURIComponent(new URL(deployed.uploads.apk.url).pathname.replace(/^\/bucket\//, ''));
    harness.storage.objects.set(key, { body: bytes('apk-X') });
    const response = await harness.request(`/api/deploy/${deployed.deployId}/complete`, { method: 'POST', token: alice.secret });
    expect(response.status).toBe(422);
    expect((await harness.json(`/api/apps/${appId}`, { cookie: alice.cookie })).statuses).toEqual(['PRIVATE', 'DRAFT']);
    expect((await harness.json('/api/apps', { cookie: alice.cookie })).map((app: any) => app.packageName)).toEqual([PACKAGE]);
  });
});
