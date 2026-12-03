import { ListIcon } from 'lucide-react';
import type { SettingsPageMeta } from '@/lib/settings-page';

export const apiKeysMeta: SettingsPageMeta = {
  href: '/settings/api-keys',
  titleKey: 'settings.apiKeys',
  icon: <ListIcon />,
};
