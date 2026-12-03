import { FilePenIcon } from 'lucide-react';
import type { SettingsPageMeta } from '@/lib/settings-page';

export const draftsMeta: SettingsPageMeta = {
  href: '/drafts',
  titleKey: 'tabs.drafts',
  icon: <FilePenIcon />,
};
