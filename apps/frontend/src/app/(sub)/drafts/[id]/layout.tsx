import type { ReactNode } from 'react';
import { DraftTabs } from '@/components/draft-tabs';

export default async function DraftLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <DraftTabs id={id} />
      {children}
    </>
  );
}
