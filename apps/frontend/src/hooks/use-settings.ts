'use client';

import type { TokenPermissions } from 'access';
import { useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { readReply } from '@/lib/reply';
import { useFingerprint, useFingerprints, useTokens } from '@/providers/resources';
import {
  addFingerprint,
  createApp,
  createToken,
  removeFingerprint,
  removeSigning,
  revokeToken,
  updateFingerprint,
  updateToken,
} from '@/server/actions';

export function useTokenActions() {
  const { data: tokens, busy, mutate } = useTokens();
  const [secret, setSecret] = useState<string>();

  const create = (input: { name: string; permissions: TokenPermissions; expiresAt?: number }) =>
    mutate(async () => setSecret(readReply(await createToken(input), z.object({ secret: z.string() })).secret));

  const update = (id: string, input: { name: string; permissions: TokenPermissions }) =>
    mutate(async () => readReply(await updateToken(id, input), z.unknown()));

  return {
    tokens,
    busy,
    secret,
    create,
    update,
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
    const registered = await mutate(async () => {
      readReply(await addFingerprint(input), z.unknown());
      readReply(await createApp(input.packageName), z.unknown());
    });
    if (!registered) return false;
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
