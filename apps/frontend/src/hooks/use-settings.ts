'use client';

import { METHODS } from 'contract';
import { type FormEvent, useState } from 'react';
import { z } from 'zod';
import { useFingerprints, useTokens } from '@/providers/resources';
import { addFingerprint, createToken, removeFingerprint, revokeToken } from '@/server/actions';

export function useTokenActions() {
  const { data: tokens, busy, mutate } = useTokens();
  const [secret, setSecret] = useState<string>();

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = {
      name: String(form.get('name')),
      methods: METHODS.filter((method) => form.get(method) !== null),
      expiresInDays: Number(form.get('expiresInDays')) || undefined,
    };
    const result = await mutate(() => createToken(input), z.object({ secret: z.string() }));
    if (!result.success) return;
    setSecret(result.data.body.secret);
    element.reset();
  }

  return {
    tokens,
    busy,
    secret,
    create,
    dismissSecret: () => setSecret(undefined),
    revoke: (id: string) => mutate(() => revokeToken(id)),
  };
}

export function useFingerprintActions() {
  const { data: fingerprints, busy, mutate } = useFingerprints();

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = { packageName: String(form.get('packageName')), sha1: String(form.get('sha1')), sha256: String(form.get('sha256')) };
    if ((await mutate(() => addFingerprint(input))).success) element.reset();
  }

  return { fingerprints, busy, register, remove: (id: string) => mutate(() => removeFingerprint(id)) };
}
