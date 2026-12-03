import { appStatusesSchema, appStatusSchema } from 'contract';
import { describe, expect, it } from 'vitest';
import { createHarness, deployBody, onboard, PACKAGE, upload } from './fakes';

const valid = [['PRIVATE', 'NODATA'], ['PRIVATE', 'DRAFT'], ['PUBLISHED'], ['PUBLISHED', 'DRAFT'], ['PRIVATE'], ['PRIVATE', 'DELETED']];
const canonical = (statuses: string[]) => [...statuses].sort().join();

describe('status schema', () => {
  it('accepts exactly the six consistent subsets', () => {
    const values = appStatusSchema.options;
    const subsets = Array.from({ length: 2 ** values.length }, (_, mask) => values.filter((_, bit) => mask & (1 << bit)));
    expect(subsets).toHaveLength(32);
    const accepted = subsets.filter((subset) => appStatusesSchema.safeParse(subset).success);
    expect(accepted.map(canonical).sort()).toEqual(valid.map(canonical).sort());
  });

  it('rejects duplicates and unknown values', () => {
    expect(appStatusesSchema.safeParse(['PRIVATE', 'PRIVATE']).success).toBe(false);
    expect(appStatusesSchema.safeParse(['PRIVATE', 'ARCHIVED']).success).toBe(false);
  });
});

describe('status transitions over HTTP', () => {
  it('keeps statuses, index and distribution consistent', async () => {
    const harness = createHarness();
    const { cookie, secret } = await onboard(harness, 'alice');

    const pending = await harness.json('/api/deploy', { method: 'POST', token: secret, body: deployBody(9) });
    const appId = pending.appId as string;

    const expectState = async (statuses: string[], distributed: number[]) => {
      expect((await harness.json(`/api/apps/${appId}`, { cookie })).statuses).toEqual(statuses);
      const index = await harness.json('/fdroid/repo/index-v2.json');
      const versions = Object.values<any>(index.packages[PACKAGE]?.versions ?? {}).map((version) => version.manifest.versionCode);
      expect(versions.sort()).toEqual(distributed);
      for (const versionCode of [1, 2, 3]) {
        const response = await harness.request(`/fdroid/repo/${PACKAGE}_${versionCode}.apk`);
        expect(response.status, `version ${versionCode}`).toBe(distributed.includes(versionCode) ? 200 : 404);
      }
    };
    const act = (action: string) => harness.request(`/api/apps/${appId}/${action}`, { method: 'POST', cookie });

    await expectState(['PRIVATE', 'NODATA'], []);
    for (const action of ['publish', 'unpublish']) {
      expect((await act(action)).status).toBe(409);
      await expectState(['PRIVATE', 'NODATA'], []);
    }

    await upload(harness, secret, 1);
    await expectState(['PRIVATE', 'DRAFT'], []);
    await act('publish');
    await expectState(['PUBLISHED'], [1]);
    await upload(harness, secret, 2);
    await expectState(['PUBLISHED', 'DRAFT'], [1]);
    await act('unpublish');
    await expectState(['PRIVATE', 'DRAFT'], []);
    await act('publish');
    await expectState(['PUBLISHED'], [1, 2]);
    await act('unpublish');
    await expectState(['PRIVATE'], []);
    await act('publish');
    await expectState(['PUBLISHED'], [1, 2]);

    await harness.json(`/api/apps/${appId}`, { method: 'DELETE', cookie });
    await expectState(['PRIVATE', 'DELETED'], []);
    for (const action of ['publish', 'unpublish']) {
      expect((await act(action)).status).toBe(409);
      await expectState(['PRIVATE', 'DELETED'], []);
    }
    expect([...harness.storage.objects.keys()].filter((key) => key.startsWith('apps/'))).toEqual([]);

    const reused = await harness.request('/api/deploy', { method: 'POST', token: secret, body: deployBody(1) });
    expect(reused.status).toBe(409);
    await upload(harness, secret, 3);
    await expectState(['PRIVATE', 'DRAFT'], []);
  });

  it('updates statuses when the last published file is removed', async () => {
    const harness = createHarness();
    const { cookie, secret } = await onboard(harness, 'alice');
    const { appId, releaseId } = await upload(harness, secret, 1);
    await harness.json(`/api/apps/${appId}/publish`, { method: 'POST', cookie });
    expect(await harness.json(`/api/apps/${appId}/files/${releaseId}`, { method: 'DELETE', cookie })).toEqual({
      statuses: ['PRIVATE', 'DELETED'],
    });
    expect((await harness.json('/fdroid/repo/index-v2.json')).packages).toEqual({});
  });
});
