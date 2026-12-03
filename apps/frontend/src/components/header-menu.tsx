'use client';

import { usePathname } from 'next/navigation';
import { MenuDrawer } from '@/components/menu-drawer';
import { useMobile } from '@/hooks/use-mobile';
import { settingsPages } from '@/lib/settings-pages';

export function HeaderMenu() {
  const pathname = usePathname();
  const mobile = useMobile();
  return mobile && settingsPages.some((page) => page.href === pathname) ? <MenuDrawer /> : null;
}
