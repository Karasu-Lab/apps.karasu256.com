'use client';

import { useT } from 'next-i18next/client';
import { useTheme } from 'next-themes';
import { LuMoon, LuSun } from 'react-icons/lu';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { t } = useT('common');
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button variant="ghost" size="icon" aria-label={t('settings.theme')} onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
      <LuSun className="dark:hidden" />
      <LuMoon className="hidden dark:block" />
    </Button>
  );
}
