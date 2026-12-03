'use client';

import { appDetailSchema, appFileSchema, appSummarySchema, deployTokenSchema, fingerprintSchema, repoInfoSchema } from 'contract';
import { z } from 'zod';
import { createResource } from './create-resource';

export const [AppsProvider, useApps] = createResource(z.array(appSummarySchema));
export const [AppProvider, useApp] = createResource(appDetailSchema);
export const [EditorProvider, useEditor] = createResource(z.object({ app: appDetailSchema, files: z.array(appFileSchema) }));
export const [RepoProvider, useRepo] = createResource(repoInfoSchema);
export const [TokensProvider, useTokens] = createResource(z.array(deployTokenSchema));
export const [FingerprintsProvider, useFingerprints] = createResource(z.array(fingerprintSchema));
export const [FingerprintProvider, useFingerprint] = createResource(fingerprintSchema);
