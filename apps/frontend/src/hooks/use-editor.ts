'use client';

import { localeSchema } from 'contract';
import { useT } from 'next-i18next/client';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { readReply } from '@/lib/reply';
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
    const metadata = {
      localized: Object.fromEntries(
        localeSchema.options.map((locale) => [
          locale,
          { name: value(`${locale}.name`), summary: value(`${locale}.summary`), description: value(`${locale}.description`) },
        ])
      ),
      license: value('license'),
      webSite: value('webSite'),
      sourceCode: value('sourceCode'),
      themeColor: value('themeColor'),
      iconVariant: value('iconVariant'),
    };
    if (await mutate(async () => readReply(await updateMetadata(id, metadata), z.unknown()))) toast.success(t('saved'));
  }

  async function uploadIcon(file: File) {
    const succeeded = await mutate(async () => {
      const upload = readReply(
        await prepareIcon(id, await describeFile(file)),
        z.object({ url: z.url(), headers: z.record(z.string(), z.string()) })
      );
      await putFile(upload, file);
      readReply(await completeIcon(id), z.unknown());
    });
    if (succeeded) toast.success(t('saved'));
  }

  const download = (fileId: string) =>
    mutate(async () => window.location.assign(readReply(await getFileUrl(id, fileId), z.object({ url: z.url() })).url));

  const remove = (fileId: string) => mutate(async () => readReply(await deleteFile(id, fileId), z.unknown()));

  return { data, busy, save, uploadIcon, download, remove };
}
