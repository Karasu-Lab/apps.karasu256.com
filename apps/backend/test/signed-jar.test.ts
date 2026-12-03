import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { signedJar } from '../src/fdroid/jar';
import { deriveSigningKey } from '../src/fdroid/signing-key';
import { bytes, testEnv } from './fakes';

const hasJarsigner = spawnSync('jarsigner', ['-help']).error === undefined;

describe('signed JAR', () => {
  it.skipIf(!hasJarsigner)('is accepted by jarsigner', async () => {
    const { privateKey, certificate } = await deriveSigningKey(testEnv.GPG_PRIVATE_KEY, testEnv.GPG_KEY_PASS);
    const jar = await signedJar('entry.json', bytes('{}'), privateKey, certificate);
    const path = join(mkdtempSync(join(tmpdir(), 'jar-')), 'entry.jar');
    writeFileSync(path, jar);
    expect(execFileSync('jarsigner', ['-J-Duser.language=en', '-verify', path]).toString()).toContain('jar verified');
  });
});
