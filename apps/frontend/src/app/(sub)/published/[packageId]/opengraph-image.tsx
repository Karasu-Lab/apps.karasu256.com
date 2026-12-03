import { publicAppSchema } from 'contract';
import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';
import { getT } from '@/i18n/server';
import { loadPublicApp } from '@/server/actions';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

async function toDataUrl(url: string): Promise<string | null> {
  const response = await fetch(url).catch(() => null);
  if (!response?.ok) return null;
  return `data:image/png;base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
}

export default async function Image({ params }: { params: Promise<{ packageId: string }> }) {
  const app = publicAppSchema.safeParse((await loadPublicApp((await params).packageId)).body).data;
  if (!app) notFound();
  const { i18n } = await getT('common');
  const text = app.metadata.localized[i18n.language === 'ja' ? 'ja' : 'en-US'] ?? app.metadata.localized['en-US'];
  const icon = app.iconUrl ? await toDataUrl(app.iconUrl) : null;
  const color = app.metadata.themeColor ?? '#5C5CAE';

  return new ImageResponse(
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', background: '#ffffff', color: '#171717' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 64, width: '100%', padding: 72 }}>
        {icon ? (
          <img src={icon} width={400} height={400} style={{ borderRadius: 72 }} />
        ) : (
          <div style={{ display: 'flex', width: 400, height: 400, borderRadius: 72, background: color }} />
        )}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 64, fontWeight: 700 }}>{text?.name ?? app.packageName}</div>
          <div style={{ display: 'block', fontSize: 32, color: '#525252', lineClamp: 4 }}>
            {text?.summary || text?.description || app.packageName}
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#737373' }}>{`${app.versionName} (${app.versionCode})`}</div>
        </div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', bottom: 0, left: 0, right: 0, height: 24, background: color }} />
    </div>,
    size
  );
}
