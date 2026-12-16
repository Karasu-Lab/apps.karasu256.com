import type { ReactNode } from 'react';
import { AppHeader } from '@/components/app-header';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main className="flex min-h-0 flex-1 flex-col gap-4">{children}</main>
    </>
  );
}
