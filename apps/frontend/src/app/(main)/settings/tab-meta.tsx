import { SettingsIcon } from 'lucide-react';
import type { SettingsPageMeta } from '@/lib/settings-page';

export const settingsTabMeta: SettingsPageMeta = {
  href: '/settings',
  titleKey: 'tabs.settings',
  icon: <SettingsIcon />,
};
