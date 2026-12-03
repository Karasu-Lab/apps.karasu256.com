'use client';

import { type AppDetail, appDetailSchema, appFileSchema, localeSchema } from 'contract';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useT } from 'next-i18next/client';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDelete } from '@/components/confirm-delete';
import { ErrorMessage } from '@/components/error-message';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useAction, useApi, useQuery } from '@/lib/api';
import { describeFile, putFile } from '@/lib/upload';

function MetadataForm({ app, onSaved }: { app: AppDetail; onSaved: () => Promise<void> }) {
  const { t } = useT('common');
  const api = useApi();
  const run = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim() || undefined;
    const body = {
      localized: Object.fromEntries(
        localeSchema.options.map((locale) => [
          locale,
          { name: value(`${locale}.name`), summary: value(`${locale}.summary`), description: value(`${locale}.description`) },
        ])
      ),
      license: value('license'),
      webSite: value('webSite'),
      sourceCode: value('sourceCode'),
    };
    if (await run(() => api(`/api/apps/${app.id}`, { method: 'PATCH', body }))) {
      toast.success(t('saved'));
      await onSaved();
    }
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        {localeSchema.options.map((locale) => (
          <FieldSet key={locale}>
            <FieldLegend>{t(`app.locale.${locale}`)}</FieldLegend>
            {(['name', 'summary'] as const).map((field) => (
              <Field key={field}>
                <FieldLabel htmlFor={`${locale}.${field}`}>{t(`app.${field}`)}</FieldLabel>
                <Input id={`${locale}.${field}`} name={`${locale}.${field}`} defaultValue={app.metadata.localized[locale]?.[field]} />
              </Field>
            ))}
            <Field>
              <FieldLabel htmlFor={`${locale}.description`}>{t('app.description')}</FieldLabel>
              <Textarea id={`${locale}.description`} name={`${locale}.description`} defaultValue={app.metadata.localized[locale]?.description} />
            </Field>
          </FieldSet>
        ))}
        {(['license', 'webSite', 'sourceCode'] as const).map((field) => (
          <Field key={field}>
            <FieldLabel htmlFor={field}>{t(`app.${field}`)}</FieldLabel>
            <Input id={field} name={field} type={field === 'license' ? 'text' : 'url'} defaultValue={app.metadata[field]} />
          </Field>
        ))}
        <Button type="submit">{t('actions.save')}</Button>
      </FieldGroup>
    </form>
  );
}

export default function EditPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useT('common');
  const api = useApi();
  const run = useAction();
  const app = useQuery(`/api/apps/${id}`, appDetailSchema);
  const files = useQuery(`/api/apps/${id}/files`, z.array(appFileSchema));
  const reload = async () => {
    await Promise.all([app.reload(), files.reload()]);
  };

  if (app.error) return <ErrorMessage error={app.error} />;
  if (!app.data) return <Skeleton className="h-40 w-full" />;

  async function uploadIcon(file: File) {
    await run(async () => {
      const upload = await api<{ url: string; headers: Record<string, string> }>(`/api/apps/${id}/icon`, {
        method: 'PUT',
        body: await describeFile(file),
      });
      await putFile(upload, file);
      await api(`/api/apps/${id}/icon/complete`, { method: 'POST' });
      toast.success(t('saved'));
    });
    await reload();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate font-medium">{app.data.packageName}</h2>
        <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} href={`/drafts/${id}/preview`}>
          {t('actions.preview')}
        </Link>
      </div>
      <Card>
        <CardContent>
          <MetadataForm key={app.data.updatedAt} app={app.data} onSaved={reload} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('app.files')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor="icon">{t('app.icon')}</FieldLabel>
            <Input
              id="icon"
              type="file"
              accept="image/png"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadIcon(file);
              }}
            />
          </Field>
          {files.data?.map((file) => (
            <div key={file.id} className="flex items-center justify-between gap-2 text-sm">
              <span>
                {file.type === 'apk' ? `APK (${file.versionCode})` : t('app.icon')} · {file.size.toLocaleString()} B
              </span>
              <span className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    run(async () => {
                      const { url } = await api<{ url: string }>(`/api/apps/${id}/files/${file.id}`);
                      window.location.assign(url);
                    })
                  }
                >
                  {t('actions.download')}
                </Button>
                <ConfirmDelete
                  onConfirm={async () => {
                    await run(() => api(`/api/apps/${id}/files/${file.id}`, { method: 'DELETE' }));
                    await reload();
                  }}
                />
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
