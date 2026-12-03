'use client';

import { localeSchema } from 'contract';
import { useT } from 'next-i18next/client';
import { ConfirmDelete } from '@/components/confirm-delete';
import { LinkButton } from '@/components/link-button';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ColorPicker } from '@/components/ui/color-picker';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useEditorActions } from '@/hooks/use-editor';

export function AppEditor({ id }: { id: string }) {
  const { t } = useT('common');
  const { data, busy, save, uploadIcon, download, remove } = useEditorActions(id);
  const app = data?.app;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        {app ? <h2 className="truncate font-medium">{app.packageName}</h2> : <Skeleton className="h-5 w-48" />}
        <LinkButton href={app && `/drafts/${id}/preview`}>{t('actions.preview')}</LinkButton>
      </div>
      <Card>
        <CardContent>
          <form key={app?.updatedAt ?? 'loading'} onSubmit={save}>
            <FieldGroup>
              {localeSchema.options.map((locale) => (
                <FieldSet key={locale} disabled={busy}>
                  <FieldLegend>{t(`app.locale.${locale}`)}</FieldLegend>
                  {(['name', 'summary'] as const).map((field) => (
                    <Field key={field}>
                      <FieldLabel htmlFor={`${locale}.${field}`}>{t(`app.${field}`)}</FieldLabel>
                      <Input
                        id={`${locale}.${field}`}
                        name={`${locale}.${field}`}
                        disabled={busy}
                        defaultValue={app?.metadata.localized[locale]?.[field]}
                      />
                    </Field>
                  ))}
                  <Field>
                    <FieldLabel htmlFor={`${locale}.description`}>{t('app.description')}</FieldLabel>
                    <Textarea
                      id={`${locale}.description`}
                      name={`${locale}.description`}
                      disabled={busy}
                      defaultValue={app?.metadata.localized[locale]?.description}
                    />
                  </Field>
                </FieldSet>
              ))}
              {(['license', 'webSite', 'sourceCode'] as const).map((field) => (
                <Field key={field}>
                  <FieldLabel htmlFor={field}>{t(`app.${field}`)}</FieldLabel>
                  <Input id={field} name={field} type={field === 'license' ? 'text' : 'url'} disabled={busy} defaultValue={app?.metadata[field]} />
                </Field>
              ))}
              <Field>
                <FieldLabel htmlFor="themeColor">{t('app.themeColor')}</FieldLabel>
                <ColorPicker
                  id="themeColor"
                  name="themeColor"
                  defaultValue={app?.metadata.themeColor}
                  clearLabel={t('app.noThemeColor')}
                  disabled={busy}
                />
              </Field>
              <Button type="submit" disabled={busy}>
                {t('actions.save')}
              </Button>
            </FieldGroup>
          </form>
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
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadIcon(file);
              }}
            />
          </Field>
          {!data && <Skeleton className="h-8 w-full" />}
          {data?.files.map((file) => (
            <div key={file.id} className="flex items-center justify-between gap-2 text-sm">
              <span>
                {file.type === 'apk' ? `APK (${file.versionCode})` : t('app.icon')} · {file.size.toLocaleString('en-US')} B
              </span>
              <span className="flex gap-2">
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void download(file.id)}>
                  {t('actions.download')}
                </Button>
                <ConfirmDelete disabled={busy} onConfirm={() => void remove(file.id)} />
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
