import type { ReactNode } from 'react';
import { AppHeader } from '@/components/app-header';
import { SectionTabs } from '@/components/section-tabs';
import { loadSession } from '@/server/session';

export default async function Layout({ children }: { children: ReactNode }) {
  const { profile } = await loadSession();
  return (
    <>
      <AppHeader />
      {profile && <SectionTabs />}
      <main className="flex flex-col gap-4">{children}</main>
    </>
  );
}
