import { z } from 'zod';

const url = z.url().transform((value) => value.replace(/\/$/, ''));

export const envSchema = z.object({
  APP_ENV: z.enum(['local', 'preview', 'production']),
  OIDC_ISSUER: url,
  OIDC_CLIENT_ID: z.string().min(1),
  OIDC_CLIENT_SECRET: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  API_URL: url,
  APP_URL: url,
  COOKIE_DOMAIN: z.string().min(1).optional(),
  COOKIE_PREFIX: z.string().min(1),
  REPO_NAME: z.string().min(1),
  STORAGE_ENDPOINT: url,
  STORAGE_BUCKET: z.string().min(1),
  STORAGE_ACCESS_KEY_ID: z.string().min(1),
  STORAGE_SECRET_ACCESS_KEY: z.string().min(1),
  STORAGE_REGION: z.string().min(1).default('auto'),
  APPS_SECRET: z.string().min(32),
  GPG_PRIVATE_KEY: z
    .string()
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(z.base64().min(1)),
  GPG_KEY_PASS: z.string().min(1),
});

export type Config = z.infer<typeof envSchema>;

export function parseEnv(env: unknown): Config {
  const result = envSchema.safeParse(env);
  if (result.success) return result.data;
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
  const reasons = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment variables: ${names.join(', ')} (${reasons.join('; ')})`);
}
