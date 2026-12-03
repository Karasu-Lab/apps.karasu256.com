'use client';

import { LanguagesIcon } from 'lucide-react';
import { useChangeLanguage, useT } from 'next-i18next/client';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function LanguageMenu() {
  const { t, i18n } = useT('common');
  const changeLanguage = useChangeLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('settings.language')} />}>
        <LanguagesIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuRadioGroup value={i18n.language} onValueChange={(language) => changeLanguage(String(language))}>
          {[
            ['en', 'English'],
            ['ja', '日本語'],
          ].map(([language, label]) => (
            <DropdownMenuRadioItem key={language} value={language}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
