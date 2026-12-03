'use client';

import { z } from 'zod';
import { readReply } from '@/lib/reply';
import { useApp, useApps } from '@/providers/resources';
import { deleteApp, setVisibility } from '@/server/actions';

export function useAppListActions() {
  const { data, failed, busy, mutate } = useApps();

  return {
    data,
    failed,
    busy,
    setPublished: (id: string, published: boolean) => mutate(async () => readReply(await setVisibility(id, published), z.unknown())),
    remove: (id: string) => mutate(async () => readReply(await deleteApp(id), z.unknown())),
  };
}

export function useAppPreviewActions(id: string) {
  const { data, busy, mutate } = useApp();

  return { data, busy, publish: () => mutate(async () => readReply(await setVisibility(id, true), z.unknown())) };
}
