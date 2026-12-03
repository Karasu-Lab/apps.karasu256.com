'use client';

import { localeSchema } from 'contract';
import { useT } from 'next-i18next/client';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { parseReply, thrownReply } from '@/lib/reply';
import { describeFile, putFile } from '@/lib/upload';
import { useEditor } from '@/providers/resources';
import { completeIcon, deleteFile, getFileUrl, prepareIcon, updateMetadata } from '@/server/actions';

export function useEditorActions(id: string) {
  const { t } = useT('common');
  const { data, busy, mutate } = useEditor();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim() || undefined;
    const result = await mutate(() =>
      updateMetadata(id, {
        localized: Object.fromEntries(
          localeSchema.options.map((locale) => [
            locale,
            { name: value(`${locale}.name`), summary: value(`${locale}.summary`), description: value(`${locale}.description`) },
          ])
        ),
        license: value('license'),
        webSite: value('webSite'),
        sourceCode: value('sourceCode'),
      })
    );
    if (result.success) toast.success(t('saved'));
  }

  async function uploadIcon(file: File) {
    const result = await mutate(async () => {
      const prepared = await prepareIcon(id, await describeFile(file));
      const upload = parseReply(prepared, z.object({ url: z.url(), headers: z.record(z.string(), z.string()) }));
      if (!upload.success) return prepared;
      try {
        await putFile(upload.data.body, file);
      } catch (error) {
        return thrownReply('PUT icon', error, 'upload_failed');
      }
      return completeIcon(id);
    });
    if (result.success) toast.success(t('saved'));
  }

  async function download(fileId: string) {
    const result = await mutate(() => getFileUrl(id, fileId), z.object({ url: z.url() }));
    if (result.success) window.location.assign(result.data.body.url);
  }

  return { data, busy, save, uploadIcon, download, remove: (fileId: string) => mutate(() => deleteFile(id, fileId)) };
}
