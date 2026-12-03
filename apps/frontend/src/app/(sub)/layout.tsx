import type { ReactNode } from 'react';
import { AppHeader } from '@/components/app-header';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main className="flex flex-col gap-4">{children}</main>
    </>
  );
}
