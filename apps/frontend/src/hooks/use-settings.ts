'use client';

import { METHODS } from 'contract';
import { useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { readReply } from '@/lib/reply';
import { useFingerprints, useTokens } from '@/providers/resources';
import { addFingerprint, createToken, removeFingerprint, revokeToken } from '@/server/actions';

export function useTokenActions() {
  const { data: tokens, busy, mutate } = useTokens();
  const [secret, setSecret] = useState<string>();
  const [expiresOn, setExpiresOn] = useState<Date>();

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = {
      name: String(form.get('name')),
      methods: METHODS.filter((method) => form.get(method) !== null),
      expiresAt: expiresOn && new Date(expiresOn).setHours(23, 59, 59, 999),
    };
    const succeeded = await mutate(async () => setSecret(readReply(await createToken(input), z.object({ secret: z.string() })).secret));
    if (!succeeded) return;
    element.reset();
    setExpiresOn(undefined);
  }

  return {
    tokens,
    busy,
    secret,
    expiresOn,
    setExpiresOn,
    create,
    dismissSecret: () => setSecret(undefined),
    revoke: (id: string) => mutate(async () => readReply(await revokeToken(id), z.unknown())),
  };
}

export function useFingerprintActions() {
  const { t } = useT('common');
  const { data: fingerprints, busy, mutate } = useFingerprints();

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = { packageName: String(form.get('packageName')), sha1: String(form.get('sha1')), sha256: String(form.get('sha256')) };
    if (!(await mutate(async () => readReply(await addFingerprint(input), z.unknown())))) return false;
    element.reset();
    toast.success(t('saved'));
    return true;
  }

  const remove = (packageName: string) => mutate(async () => readReply(await removeFingerprint(packageName), z.unknown()));

  return { fingerprints, busy, register, remove };
}
