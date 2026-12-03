'use client';

import { usePathname } from 'next/navigation';
import { MenuDrawer } from '@/components/menu-drawer';
import { useMobile } from '@/hooks/use-mobile';

export function HeaderMenu() {
  const section = usePathname().split('/')[1];
  const mobile = useMobile();
  return mobile && (section === 'settings' || section === 'apps') ? <MenuDrawer /> : null;
}
