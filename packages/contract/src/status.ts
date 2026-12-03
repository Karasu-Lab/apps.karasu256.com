import { AppStatus } from 'access';
import { z } from 'zod';

export const appStatusSchema = z.enum(AppStatus);

export const appStatusesSchema = z.array(appStatusSchema).superRefine((statuses, context) => {
  const has = (status: AppStatus) => statuses.includes(status);
  const reject = (message: string) => context.addIssue({ code: 'custom', message });

  if (new Set(statuses).size !== statuses.length) reject('Statuses must be unique');
  if (has(AppStatus.PUBLISHED) === has(AppStatus.PRIVATE)) reject('Exactly one of PUBLISHED and PRIVATE is required');
  if (has(AppStatus.NODATA) && has(AppStatus.DELETED)) reject('NODATA and DELETED are exclusive');
  if ((has(AppStatus.NODATA) || has(AppStatus.DELETED)) && (has(AppStatus.PUBLISHED) || has(AppStatus.DRAFT))) {
    reject('An app without data can be neither published nor a draft');
  }
});
