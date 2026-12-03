'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { buttonVariants } from '@/components/ui/button';
import { settingsPages } from '@/lib/settings-pages';

export function SettingsMenu({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const { t } = useT('common');
  const pathname = usePathname();

  return (
    <nav className={className}>
      {settingsPages.map((page) => (
        <Link
          key={page.href}
          href={page.href}
          onClick={onNavigate}
          aria-current={pathname === page.href ? 'page' : undefined}
          className={buttonVariants({ variant: pathname === page.href ? 'secondary' : 'ghost', className: 'justify-start' })}
        >
          {page.icon}
          {t(page.titleKey)}
        </Link>
      ))}
    </nav>
  );
}
