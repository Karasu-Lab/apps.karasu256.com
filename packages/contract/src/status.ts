import { z } from 'zod';

export const appStatusSchema = z.enum(['PUBLISHED', 'DRAFT', 'NODATA', 'DELETED', 'PRIVATE']);

export type AppStatus = z.infer<typeof appStatusSchema>;

export const appStatusesSchema = z.array(appStatusSchema).superRefine((statuses, context) => {
  const has = (status: AppStatus) => statuses.includes(status);
  const reject = (message: string) => context.addIssue({ code: 'custom', message });

  if (new Set(statuses).size !== statuses.length) reject('Statuses must be unique');
  if (has('PUBLISHED') === has('PRIVATE')) reject('Exactly one of PUBLISHED and PRIVATE is required');
  if (has('NODATA') && has('DELETED')) reject('NODATA and DELETED are exclusive');
  if ((has('NODATA') || has('DELETED')) && (has('PUBLISHED') || has('DRAFT'))) {
    reject('An app without data can be neither published nor a draft');
  }
});
