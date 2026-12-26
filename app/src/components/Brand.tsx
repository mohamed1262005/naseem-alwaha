import React from 'react';
import { useAuth } from '../lib/auth';

/** Neutral placeholder mark used until the owner's logo is uploaded. */
function Placeholder({ size, rounded }: { size: number; rounded: number }) {
  return (
    <div
      className="brand-mark"
      style={{ width: size, height: size, borderRadius: rounded }}
      aria-label="شعار"
    >
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 64 64" fill="none">
        <path d="M14 46V28l18-12 18 12v18" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        <rect x="26" y="34" width="12" height="12" fill="currentColor" />
      </svg>
    </div>
  );
}

/**
 * Brand logo slot. Shows settings.logo_url when the owner uploads a logo,
 * otherwise a neutral placeholder. Swap the logo from Settings, no code change.
 */
export function BrandLogo({ size = 44, rounded = 13, logoUrl }: { size?: number; rounded?: number; logoUrl?: string | null }) {
  const { settings } = useAuth();
  const url = logoUrl !== undefined ? logoUrl : settings?.logo_url;
  if (url) {
    return (
      <img
        src={url}
        alt=""
        style={{ width: size, height: size, borderRadius: rounded, objectFit: 'contain', background: '#fff', flex: '0 0 auto' }}
      />
    );
  }
  return <Placeholder size={size} rounded={rounded} />;
}

export function BrandName({ name, sub }: { name?: string | null; sub?: string }) {
  const { settings } = useAuth();
  return (
    <div>
      <div className="brand-name">{name || settings?.org_name || 'إدارة الأملاك'}</div>
      <div className="brand-sub">{sub || (settings as any)?.org_name_en || 'إدارة العقارات والإيجارات'}</div>
    </div>
  );
}

/** Applies the owner's brand colours to the whole UI from one place. */
export function applyBrandColors(primary?: string | null, accent?: string | null) {
  const root = document.documentElement;
  if (primary) {
    root.style.setProperty('--navy', primary);
    root.style.setProperty('--navy-2', primary);
  }
  if (accent) {
    root.style.setProperty('--gold', accent);
    root.style.setProperty('--gold-soft', accent + '22');
  }
}
