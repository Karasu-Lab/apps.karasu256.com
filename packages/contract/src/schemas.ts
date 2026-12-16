import { z } from 'zod';
import { HttpMethod, Resource, TokenScopes } from 'access';
import { appStatusesSchema } from './status';

export const packageNameSchema = z
  .string()
  .max(255)
  .regex(/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/);

const hexDigest = (length: number) =>
  z
    .string()
    .transform((value) => value.replace(/[:\s]/g, '').toLowerCase())
    .pipe(z.string().regex(new RegExp(`^[0-9a-f]{${length}}$`)));

export const sha256Schema = hexDigest(64);

const certificateFingerprint = (bytes: number) =>
  z
    .string()
    .transform((value) => value.replace(/[:\s]/g, '').toUpperCase())
    .pipe(z.string().regex(new RegExp(`^[0-9A-F]{${bytes * 2}}$`)))
    .transform((value) => value.replace(/(..)(?=.)/g, '$1:'));

export const certificateSha1Schema = certificateFingerprint(20);
export const certificateSha256Schema = certificateFingerprint(32);

export const iconUploadSchema = z.object({
  size: z
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  sha256: sha256Schema,
});

export const buildVariantSchema = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,99}$/);

export const apkIconQuerySchema = z.object({
  variant: buildVariantSchema,
  version: z.coerce.number().int().positive().optional(),
});

export type ApkIconQuery = z.output<typeof apkIconQuerySchema>;

export const deployRequestSchema = z.object({
  packageName: packageNameSchema,
  variant: buildVariantSchema.default('release'),
  versionCode: z.int().positive(),
  versionName: z.string().min(1).max(100),
  minSdkVersion: z.int().positive(),
  targetSdkVersion: z.int().positive(),
  maxSdkVersion: z.int().positive().optional(),
  permissions: z.array(z.string().max(255)).max(500).default([]),
  nativecode: z.array(z.string().max(50)).max(20).default([]),
  name: z.string().min(1).max(100).optional(),
  signer: z.object({ sha1: certificateSha1Schema, sha256: certificateSha256Schema }),
  apk: z.object({
    fileName: z.string().min(1).max(255),
    size: z
      .int()
      .positive()
      .max(5 * 1024 * 1024 * 1024),
    sha256: sha256Schema,
  }),
  icon: iconUploadSchema.optional(),
});

export type DeployRequest = z.input<typeof deployRequestSchema>;

export const localeSchema = z.enum(['en-US', 'ja']);

export const localizedTextSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  summary: z.string().max(200).optional(),
  description: z.string().max(4000).optional(),
});

export const appMetadataSchema = z.object({
  localized: z.partialRecord(localeSchema, localizedTextSchema).default({}),
  license: z.string().max(100).optional(),
  webSite: z.url({ protocol: /^https?$/ }).optional(),
  sourceCode: z.url({ protocol: /^https?$/ }).optional(),
  iconVariant: z.lazy(() => buildVariantSchema).optional(),
  themeColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

export type AppMetadata = z.infer<typeof appMetadataSchema>;

const permissionRecord = z.partialRecord(z.enum(Resource), z.array(z.enum(HttpMethod)));

export const tokenPermissionsSchema = permissionRecord
  .refine((permissions) => new TokenScopes(permissions).isValid)
  .refine((permissions) => !new TokenScopes(permissions).isEmpty);

export const updateTokenSchema = z.object({
  name: z.string().min(1).max(100),
  permissions: tokenPermissionsSchema,
});

export const createTokenSchema = updateTokenSchema.extend({
  expiresAt: z
    .int()
    .refine((value) => value > Date.now(), 'Expiration must be in the future')
    .optional(),
});

export const updateFingerprintSchema = z.object({
  sha1: certificateSha1Schema,
  sha256: certificateSha256Schema,
});

export const createFingerprintSchema = updateFingerprintSchema.extend({ packageName: packageNameSchema });

export const createAppSchema = z.object({ packageName: packageNameSchema });

export const appSummarySchema = z.object({
  id: z.string(),
  packageName: z.string(),
  statuses: appStatusesSchema,
  metadata: appMetadataSchema,
  hasIcon: z.boolean(),
  iconUrl: z.string().optional(),
  updatedAt: z.number(),
});

export type AppSummary = z.infer<typeof appSummarySchema>;

export const releaseSchema = z.object({
  id: z.string(),
  versionCode: z.number(),
  versionName: z.string(),
  minSdkVersion: z.number(),
  targetSdkVersion: z.number(),
  maxSdkVersion: z.number().nullable(),
  permissions: z.array(z.string()),
  nativecode: z.array(z.string()),
  signerSha1: z.string(),
  signerSha256: z.string(),
  size: z.number(),
  sha256: z.string(),
  uploadedAt: z.number().nullable(),
  publishedAt: z.number().nullable(),
  deletedAt: z.number().nullable(),
});

export type Release = z.infer<typeof releaseSchema>;

export const appDetailSchema = appSummarySchema.extend({ releases: z.array(releaseSchema) });

export type AppDetail = z.infer<typeof appDetailSchema>;

export const publicAppSchema = z.object({
  packageName: z.string(),
  metadata: appMetadataSchema,
  versionCode: z.number(),
  versionName: z.string(),
  size: z.number(),
  sha256: z.string(),
  iconUrl: z.string().nullable(),
});

export type PublicApp = z.infer<typeof publicAppSchema>;

export const downloadSchema = z.object({ url: z.url() });

export const appFileSchema = z.object({
  id: z.string(),
  type: z.enum(['apk', 'icon']),
  size: z.number(),
  sha256: z.string(),
  versionCode: z.number().nullable(),
});

export type AppFile = z.infer<typeof appFileSchema>;

export const deployTokenSchema = z.object({
  id: z.string(),
  name: z.string(),
  prefix: z.string(),
  permissions: permissionRecord,
  createdAt: z.number(),
  expiresAt: z.number().nullable(),
  revokedAt: z.number().nullable(),
  lastUsedAt: z.number().nullable(),
});

export type DeployToken = z.infer<typeof deployTokenSchema>;

export const fingerprintSchema = z.object({
  sha1: z.string(),
  sha256: z.string(),
});

export type Fingerprint = z.infer<typeof fingerprintSchema>;

export const appVersionSchema = z.object({
  versionCode: z.number(),
  versionName: z.string(),
});

export type AppVersion = z.infer<typeof appVersionSchema>;

export const appSigningSchema = z.object({
  packageName: z.string(),
  fingerprints: z.array(fingerprintSchema),
  latestVersion: appVersionSchema.nullable(),
});

export type AppSigning = z.infer<typeof appSigningSchema>;

export const repoInfoSchema = z.object({
  address: z.string(),
  fingerprint: z.string(),
  addUrl: z.string(),
});

export type RepoInfo = z.infer<typeof repoInfoSchema>;

export const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
});

export type Profile = z.infer<typeof profileSchema>;

export const identityConflictSchema = profileSchema.extend({
  kind: z.enum(['migration', 'merge']),
  apps: z.number(),
  tokens: z.number(),
  signing: z.number(),
});

export type IdentityConflict = z.infer<typeof identityConflictSchema>;

export const mergeIdentitySchema = z.object({ sourceId: z.string().min(1) });
