'use client';

import type { AppSummary } from 'contract';
import { useEffect, useState } from 'react';
import { BsAndroid2 } from 'react-icons/bs';
import { z } from 'zod';
import { Skeleton } from '@/components/ui/skeleton';
import { readReply } from '@/lib/reply';
import { getFileUrl } from '@/server/actions';

export function AppIcon({ app }: { app: AppSummary | undefined }) {
  const [url, setUrl] = useState<string | null>();
  const id = app?.id;
  const hasIcon = app?.hasIcon;
  const iconUrl = app?.iconUrl;
  const updatedAt = app?.updatedAt;

  useEffect(() => {
    if (!id) return;
    if (iconUrl) return setUrl(iconUrl);
    if (!hasIcon) return setUrl(null);
    let active = true;
    getFileUrl(id, 'icon')
      .then((reply) => active && setUrl(readReply(reply, z.object({ url: z.url() })).url))
      .catch(() => active && setUrl(null));
    return () => {
      active = false;
    };
  }, [id, hasIcon, iconUrl, updatedAt]);

  if (url === undefined) return <Skeleton className="size-14 shrink-0 rounded-lg" />;
  if (url === null) return <BsAndroid2 className="size-14 shrink-0 text-muted-foreground" />;
  return <img className="size-14 shrink-0 rounded-lg object-cover" src={url} alt="" onError={() => setUrl(null)} />;
}
