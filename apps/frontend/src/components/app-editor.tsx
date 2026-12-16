'use client';

import { localeSchema } from 'contract';
import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { BsAndroid2 } from 'react-icons/bs';
import { AppFileItem } from '@/components/app-file-item';
import { AppIcon } from '@/components/app-icon';
import { DraftTabs } from '@/components/draft-tabs';
import { IconVariantField } from '@/components/icon-variant-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ColorPicker } from '@/components/ui/color-picker';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ItemGroup } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useEditorActions } from '@/hooks/use-editor';

export function AppEditor({ id }: { id: string }) {
  const { t, i18n } = useT('common');
  const [locale, setLocale] = useState(i18n.language === 'ja' ? 'ja' : 'en-US');
  const { data, busy, save, uploadIcon, download, remove } = useEditorActions(id);
  const app = data?.app;

  return (
    <>
      {app ? <h2 className="shrink-0 truncate font-medium">{app.packageName}</h2> : <Skeleton className="h-5 w-48 shrink-0" />}
      <DraftTabs id={id} />
      <div
        data-fill-screen
        className="grid gap-4 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1fr)_20rem] md:grid-rows-[minmax(0,1fr)] md:items-start lg:grid-cols-[minmax(0,1fr)_24rem]"
      >
        <Card className="md:max-h-full">
          <CardContent className="md:min-h-0 md:overflow-y-auto md:py-1">
            <form key={app?.updatedAt ?? 'loading'} onSubmit={save}>
              <FieldGroup>
                <Tabs value={locale} onValueChange={setLocale}>
                  <TabsList>
                    {localeSchema.options.map((option) => (
                      <TabsTrigger key={option} value={option}>
                        {t(`app.locale.${option}`)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {localeSchema.options.map((option) => (
                    <TabsContent key={option} value={option} keepMounted>
                      <FieldGroup>
                        {(['name', 'summary'] as const).map((field) => (
                          <Field key={field}>
                            <FieldLabel htmlFor={`${option}.${field}`}>{t(`app.${field}`)}</FieldLabel>
                            <Input
                              id={`${option}.${field}`}
                              name={`${option}.${field}`}
                              disabled={busy}
                              defaultValue={app?.metadata.localized[option]?.[field]}
                            />
                          </Field>
                        ))}
                        <Field>
                          <FieldLabel htmlFor={`${option}.description`}>{t('app.description')}</FieldLabel>
                          <Textarea
                            id={`${option}.description`}
                            name={`${option}.description`}
                            disabled={busy}
                            defaultValue={app?.metadata.localized[option]?.description}
                          />
                        </Field>
                      </FieldGroup>
                    </TabsContent>
                  ))}
                </Tabs>
                {(['license', 'webSite', 'sourceCode'] as const).map((field) => (
                  <Field key={field}>
                    <FieldLabel htmlFor={field}>{t(`app.${field}`)}</FieldLabel>
                    <Input id={field} name={field} type={field === 'license' ? 'text' : 'url'} disabled={busy} defaultValue={app?.metadata[field]} />
                  </Field>
                ))}
                {!!data?.variants.length && <IconVariantField variants={data.variants} defaultValue={app?.metadata.iconVariant} disabled={busy} />}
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
        <Card className="md:max-h-full">
          <CardHeader>
            <CardTitle>{t('app.files')}</CardTitle>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-col gap-3">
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
            {!data && <Skeleton className="h-32 w-full" />}
            <ItemGroup className="min-h-0 gap-2 md:overflow-y-auto">
              {data?.files.map((file) => (
                <AppFileItem
                  key={file.id}
                  icon={file.type === 'apk' ? <BsAndroid2 className="size-14 text-muted-foreground" /> : <AppIcon app={app} />}
                  label={
                    file.type === 'apk'
                      ? t('app.apk', {
                          versionName: app?.releases.find((release) => release.id === file.id)?.versionName,
                          versionCode: file.versionCode,
                        })
                      : t('app.icon')
                  }
                  size={file.size}
                  busy={busy}
                  onDownload={() => void download(file.id)}
                  onDelete={() => void remove(file.id)}
                />
              ))}
            </ItemGroup>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
