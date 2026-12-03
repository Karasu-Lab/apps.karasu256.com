import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deploy } from '../../../action/deploy.mjs';
import { API_URL, createHarness, onboard, PACKAGE, SIGNER, STORAGE_URL } from './fakes';

const outputs: Record<string, string> = {
  aapt2: [
    `package: name='${PACKAGE}' versionCode='4' versionName='1.4' platformBuildVersionName='15'`,
    `minSdkVersion:'24'`,
    `targetSdkVersion:'35'`,
    `uses-permission: name='android.permission.INTERNET'`,
    `application-label:'Example'`,
    `native-code: 'arm64-v8a' 'x86_64'`,
  ].join('\n'),
  apksigner: [`Signer #1 certificate SHA-256 digest: ${SIGNER.sha256}`, `Signer #1 certificate SHA-1 digest: ${SIGNER.sha1}`].join('\n'),
};

describe('deploy action', () => {
  it('creates a draft from a built APK', async () => {
    const harness = createHarness();
    const { cookie, secret } = await onboard(harness, 'alice');
    const directory = mkdtempSync(join(tmpdir(), 'apk-'));
    const apk = join(directory, 'app.apk');
    const icon = join(directory, 'icon.png');
    writeFileSync(apk, 'apk-content');
    writeFileSync(icon, 'png-content');

    const result = await deploy({
      apiUrl: API_URL,
      token: secret,
      apk,
      icon,
      run: (name) => outputs[name],
      request: (url, init) => {
        if (url.startsWith(STORAGE_URL)) return harness.storage.fetch(url, init);
        return harness.request(url.slice(API_URL.length), { method: init.method, token: secret, body: init.body && JSON.parse(init.body) });
      },
    });

    expect(result.statuses).toEqual(['PRIVATE', 'DRAFT']);
    const app = await harness.json(`/api/apps/${result.appId}`, { cookie });
    expect(app).toMatchObject({ packageName: PACKAGE, hasIcon: true });
    expect(app.releases[0]).toMatchObject({ versionCode: 4, nativecode: ['arm64-v8a', 'x86_64'], permissions: ['android.permission.INTERNET'] });
  });

  it('refuses app bundles', async () => {
    await expect(deploy({ apiUrl: API_URL, token: 'x', apk: 'app.aab' })).rejects.toThrow('not supported');
  });
});
