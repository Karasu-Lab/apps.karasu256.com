import { appListMeta } from '@/app/(main)/apps/meta';
import { apiKeysMeta } from '@/app/(main)/settings/api-keys/meta';
import { apiSettingsMeta } from '@/app/(main)/settings/meta';
import { appRegistrationMeta } from '@/app/(main)/settings/signing/meta';

export const settingsPages = [apiSettingsMeta, apiKeysMeta, appRegistrationMeta, appListMeta];
