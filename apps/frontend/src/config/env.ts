import { getCloudflareContext } from '@opennextjs/cloudflare';
import { z } from 'zod';

export function parseEnv(env: unknown = process.env) {
  const url = z.url().transform((value) => value.replace(/\/$/, ''));
  const result = z.object({ API_URL: url, ACCOUNTS_URL: url }).safeParse(env);
  if (result.success) return result.data;
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
  throw new Error(`Invalid environment variables: ${names.join(', ')}`);
}

export function apiBinding(context: unknown = getCloudflareContext()) {
  const binding = z.object({ env: z.object({ API: z.custom<{ fetch(request: Request): Promise<Response> }>(Boolean) }) });
  return binding.parse(context).env.API;
}
