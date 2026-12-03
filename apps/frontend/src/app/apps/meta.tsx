import { LayoutListIcon } from 'lucide-react';
import type { SettingsPageMeta } from '@/lib/settings-page';

export const appListMeta: SettingsPageMeta = {
  href: '/apps',
  titleKey: 'registeredApps.title',
  icon: <LayoutListIcon />,
};
