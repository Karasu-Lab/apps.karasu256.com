import type { ReactNode } from 'react';
import { loadSession } from '@/server/session';

export async function RequireSession({ children }: { children: ReactNode }) {
  const { profile } = await loadSession();
  return profile ? children : null;
}
