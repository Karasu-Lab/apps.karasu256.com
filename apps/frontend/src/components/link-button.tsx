import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';

export function LinkButton({ href, children }: { href: string | undefined; children: ReactNode }) {
  if (!href) {
    return (
      <Button variant="outline" size="sm" disabled>
        {children}
      </Button>
    );
  }
  return (
    <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} href={href}>
      {children}
    </Link>
  );
}
