'use client';

import { METHODS } from 'contract';
import { useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { readReply } from '@/lib/reply';
import { useFingerprint, useFingerprints, useTokens } from '@/providers/resources';
import { addFingerprint, createToken, removeFingerprint, removeSigning, revokeToken, updateFingerprint } from '@/server/actions';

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

export function useFingerprintRegistration(mutate: (action: () => Promise<unknown>) => Promise<boolean>) {
  const { t } = useT('common');

  return async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const input = { packageName: String(form.get('packageName')), sha1: String(form.get('sha1')), sha256: String(form.get('sha256')) };
    if (!(await mutate(async () => readReply(await addFingerprint(input), z.unknown())))) return false;
    element.reset();
    toast.success(t('saved'));
    return true;
  };
}

export function useFingerprintActions() {
  const { data: fingerprints, busy, mutate } = useFingerprints();
  const register = useFingerprintRegistration(mutate);

  const remove = (packageName: string) => mutate(async () => readReply(await removeSigning(packageName), z.unknown()));

  return { fingerprints, busy, register, remove };
}

export function useAppFingerprintActions() {
  const { t } = useT('common');
  const { data, failed, busy, mutate } = useFingerprint();
  const register = useFingerprintRegistration(mutate);

  async function update(sha256: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { sha1: String(form.get('sha1')), sha256: String(form.get('sha256')) };
    if (!(await mutate(async () => readReply(await updateFingerprint(data!.packageName, sha256, input), z.unknown())))) return false;
    toast.success(t('saved'));
    return true;
  }

  const remove = (sha256: string) => mutate(async () => readReply(await removeFingerprint(data!.packageName, sha256), z.unknown()));

  return { signing: data, failed, busy, register, update, remove };
}
