import { ClientRedirect } from '@/components/client-redirect';

function localPath(next: string | string[] | undefined, fallback = '/published'): string {
  if (typeof next !== 'string') return fallback;
  const base = 'http://localhost';
  const url = new URL(next, base);
  return url.origin === base && url.pathname !== '/' ? `${url.pathname}${url.search}${url.hash}` : fallback;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <ClientRedirect to={localPath((await searchParams).next)} />;
}
