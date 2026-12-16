'use client';

import {
  appDetailSchema,
  appFileSchema,
  appSigningSchema,
  appSummarySchema,
  buildVariantSchema,
  deployTokenSchema,
  identityConflictSchema,
  publicAppSchema,
  repoInfoSchema,
} from 'contract';
import { z } from 'zod';
import { createResource } from './create-resource';

export const [AppsProvider, useApps] = createResource(z.array(appSummarySchema));
export const [AppProvider, useApp] = createResource(appDetailSchema);
export const [EditorProvider, useEditor] = createResource(
  z.object({ app: appDetailSchema, files: z.array(appFileSchema), variants: z.array(buildVariantSchema) })
);
export const [PublicAppProvider, usePublicApp] = createResource(publicAppSchema);
export const [RepoProvider, useRepo] = createResource(repoInfoSchema);
export const [TokensProvider, useTokens] = createResource(z.array(deployTokenSchema));
export const [IdentityConflictsProvider, useIdentityConflicts] = createResource(z.array(identityConflictSchema));
export const [FingerprintsProvider, useFingerprints] = createResource(z.array(appSigningSchema));
export const [FingerprintProvider, useFingerprint] = createResource(appSigningSchema);
