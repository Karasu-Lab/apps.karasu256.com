'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { useMobile } from '@/hooks/use-mobile';
import { settingsPages } from '@/lib/settings-pages';

export function SettingsLayout({ children }: { children: ReactNode }) {
  const { t } = useT('common');
  const pathname = usePathname();
  const mobile = useMobile();

  return (
    <div className={mobile ? 'flex flex-col gap-4' : 'flex items-start gap-6'}>
      <nav className={mobile ? 'flex flex-col gap-1' : 'flex w-2/5 shrink-0 flex-col gap-1'}>
        {settingsPages.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            aria-current={pathname === page.href ? 'page' : undefined}
            className={buttonVariants({ variant: pathname === page.href ? 'secondary' : 'ghost', className: 'justify-start' })}
          >
            {page.icon}
            {t(page.titleKey)}
          </Link>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
    </div>
  );
}
