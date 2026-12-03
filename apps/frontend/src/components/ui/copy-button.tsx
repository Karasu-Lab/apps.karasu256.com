'use client';

import { CheckIcon, CopyIcon } from 'lucide-react';
import { type ComponentProps, useState } from 'react';

import { Button } from '@/components/ui/button';

function CopyButton({ content, ...props }: Omit<ComponentProps<typeof Button>, 'children' | 'onClick'> & { content: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <Button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      {...props}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </Button>
  );
}

export { CopyButton };
