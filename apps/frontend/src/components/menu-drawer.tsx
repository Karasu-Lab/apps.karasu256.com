'use client';

import { MenuIcon } from 'lucide-react';
import { useT } from 'next-i18next/client';
import { SettingsMenu } from '@/components/settings-menu';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useMenuDrawer } from '@/providers/menu-drawer';

export function MenuDrawer() {
  const { t } = useT('common');
  const { open, setOpen } = useMenuDrawer();

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="left">
      <DrawerTrigger render={<Button variant="ghost" size="icon" aria-label={t('menu')} />}>
        <MenuIcon />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t('menu')}</DrawerTitle>
        </DrawerHeader>
        <SettingsMenu className="flex flex-col gap-1 p-4" onNavigate={() => setOpen(false)} />
      </DrawerContent>
    </Drawer>
  );
}
