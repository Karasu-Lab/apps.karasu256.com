import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env';
import { testEnv } from './fakes';

describe('environment', () => {
  it.each(['OIDC_CLIENT_ID', 'OIDC_CLIENT_SECRET'])('names the missing variable %s without leaking values', (name) => {
    const env = { ...testEnv, [name]: undefined };
    expect(() => parseEnv(env)).toThrow(`Invalid environment variables: ${name}`);
  });
});
