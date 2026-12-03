import type { ReactNode } from 'react';
import { SignInCard } from '@/components/sign-in-card';
import { parseEnv } from '@/config/env';
import { loadSession } from '@/server/session';

export async function RequireSession({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const { profile } = await loadSession();
  if (profile) return children;
  return fallback === undefined ? <SignInCard apiUrl={parseEnv().API_URL} /> : fallback;
}
