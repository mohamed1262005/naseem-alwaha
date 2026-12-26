import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, BedDouble, Ruler, MessageCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { money } from '../lib/format';
import type { Listing } from '../lib/types';
import { applyBrandColors } from '../components/Brand';
import { usePrefs } from '../lib/prefs';
import { t } from '../lib/dict';
import { Moon, Sun, Languages } from 'lucide-react';

export default function PublicSite() {
  const { lang, theme, toggleLang, toggleTheme } = usePrefs();
  const [listings, setListings] = useState<Listing[]>([]);
  const [org, setOrg] = useState<{ org_name: string; org_name_en?: string; whatsapp_number: string | null; logo_url?: string | null; brand_color?: string; accent_color?: string } | null>(null);
  const [tab, setTab] = useState<'all' | 'unit' | 'room'>('all');
  const [area, setArea] = useState('all');
  const [maxRent, setMaxRent] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: l }, { data: s }] = await Promise.all([
        supabase.rpc('public_listings'),
        supabase.rpc('public_settings'),
      ]);
      setListings((l as Listing[]) || []);
      const o = (s as any)?.[0] || null;
      setOrg(o);
      if (o) applyBrandColors(o.brand_color, o.accent_color);
      setLoading(false);
    })();
  }, []);

  const areas = useMemo(() => Array.from(new Set(listings.map((l) => l.area).filter(Boolean))) as string[], [listings]);
  const shown = useMemo(() => listings.filter((l) => {
    if (tab !== 'all' && l.kind !== tab) return false;
    if (area !== 'all' && l.area !== area) return false;
    if (maxRent !== 'all' && Number(l.rent) > Number(maxRent)) return false;
    if (q && !(l.title + ' ' + (l.description || '') + ' ' + l.building_name + ' ' + (l.area || '')).toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [listings, tab, area, maxRent, q]);
  const featured = useMemo(() => listings.find((l) => l.available) || listings[0], [listings]);
  const available = listings.filter((l) => l.available).length;
  const wa = (org?.whatsapp_number || '').replace(/[^\d]/g, '');

  return (
    <div className="site">
      <div className="site-nav">
        <div className="brand">
          {org?.logo_url ? (
            <img src={org.logo_url} alt="" style={{ width: 44, height: 44, borderRadius: 13, objectFit: 'contain', background: '#fff' }} />
          ) : (
            <div className="brand-mark" style={{ background: 'var(--navy)' }}>
              <svg width="22" height="22" viewBox="0 0 64 64" fill="none">
                <path d="M14 46V28l18-12 18 12v18" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
                <rect x="26" y="34" width="12" height="12" fill="currentColor" />
              </svg>
            </div>
          )}
          <div>
            <div className="brand-name" style={{ color: 'var(--navy)' }}>{org?.org_name || 'أملاك'}</div>
            <div className="brand-sub" style={{ color: 'var(--muted)' }}>شقق وغرف للإيجار في الإمارات</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="pref-btn" onClick={toggleLang}><Languages size={13} /> {t('language', lang)}</button>
          <button className="pref-btn" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}</button>
          <a className="btn btn-ghost site-admin-link" href="#/login">{t('admin_login', lang)}</a>
          {wa && <a className="btn btn-wa" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> واتساب</a>}
        </div>
      </div>

      <div className="site-hero">
        <div>
          <div className="badge gold" style={{ marginBottom: 14 }}>متاح الآن {available} وحدة</div>
          <h1>{t('hero_title', lang)}</h1>
          <p>{t('hero_sub', lang)}</p>
          <div className="hero-stats">
            <div className="hero-stat"><b>{listings.length}</b><span>{t('units_listed', lang)}</span></div>
            <div className="hero-stat"><b>{new Set(listings.map((l) => l.building_name)).size}</b><span>{t('buildings_count', lang)}</span></div>
            <div className="hero-stat"><b>{new Set(listings.map((l) => l.area)).size}</b><span>{t('areas_count', lang)}</span></div>
          </div>
        </div>
        <div className="hero-visual">
          <div>
            <div style={{ fontSize: 12, color: '#A9BFD1', marginBottom: 8 }}>{featured ? (featured.kind === 'unit' ? 'شقة معروضة الآن' : 'غرفة معروضة الآن') : 'وحدات للإيجار'}</div>
            <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.5 }}>
              {featured ? <>{featured.title}<br /><span style={{ fontSize: 14, color: '#A9BFD1', fontWeight: 500 }}>{featured.building_name} · {featured.area}، {featured.city}</span></> : <>شقق وغرف مفروشة بإيجار شهري</>}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: 12, color: '#A9BFD1' }}>الإيجار الشهري</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#E7C877' }}>{money(featured?.rent ?? 1400)}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <span className="badge" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'transparent' }}>{featured?.bedrooms ? featured.bedrooms + ' غرف' : 'مفروشة'}</span>
              <span className="badge" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'transparent' }}>إيجار شهري</span>
            </div>
          </div>
        </div>
      </div>

      <div className="site-filters">
        <div className="segmented" style={{ background: '#fff' }}>
          <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>{t('all', lang)}</button>
          <button className={tab === 'unit' ? 'on' : ''} onClick={() => setTab('unit')}>{t('apartments', lang)}</button>
          <button className={tab === 'room' ? 'on' : ''} onClick={() => setTab('room')}>{t('rooms', lang)}</button>
        </div>
        <select className="input site-select" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="all">{t('all_areas', lang)}</option>
          {areas.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="input site-select" value={maxRent} onChange={(e) => setMaxRent(e.target.value)}>
          <option value="all">{t('any_price', lang)}</option>
          <option value="1500">حتى 1,500 د.إ</option>
          <option value="2500">حتى 2,500 د.إ</option>
          <option value="5000">حتى 5,000 د.إ</option>
          <option value="8000">حتى 8,000 د.إ</option>
        </select>
        <input className="input site-select" style={{ flex: 1, minWidth: 180 }} placeholder={t('search_placeholder', lang)} value={q} onChange={(e) => setQ(e.target.value)} />
        <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{shown.length} وحدة · الأسعار بالدرهم شهرياً</div>
      </div>

      <div className="listing-grid">
        {loading && [1, 2, 3].map((i) => <div key={i} className="listing"><div className="listing-top" /><div className="listing-body"><div className="skeleton" style={{ width: '60%' }} /><div className="skeleton" style={{ width: '80%' }} /></div></div>)}
        {!loading && shown.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--muted)' }}>مفيش وحدات معروضة حالياً.</div>}
        {shown.map((l) => (
          <div className="listing" key={l.kind + l.id}>
            <div className="listing-top">
              <span className="badge" style={{ color: l.available ? 'var(--ok)' : 'var(--warn)' }}>
                {l.available ? t('available_now', lang) : t('reserved', lang)}
              </span>
              <div>
                <div style={{ fontSize: 11, color: '#A9BFD1' }}>{l.kind === 'unit' ? 'شقة كاملة' : 'غرفة'}</div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{l.building_name}</div>
              </div>
            </div>
            <div className="listing-body">
              <div style={{ fontWeight: 700, fontSize: 15 }}>{l.title}</div>
              {l.description && <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.8 }}>{l.description}</div>}
              <div className="listing-meta">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {l.area}، {l.city}</span>
                {l.bedrooms != null && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><BedDouble size={12} /> {l.bedrooms} غرف</span>}
                {l.size_sqm != null && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Ruler size={12} /> {l.size_sqm} م²</span>}
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 }}>
                <div className="listing-price">{money(l.rent)} <span>/ {t('per_month', lang)}</span></div>
                {wa ? (
                  <a className="btn btn-gold btn-sm" href={`https://wa.me/${wa}?text=${encodeURIComponent(`مرحباً، مهتم بـ${l.title} في ${l.area}`)}`} target="_blank" rel="noreferrer">
                    <MessageCircle size={14} /> {t('enquiry', lang)}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: '#0F2B46', color: '#fff', padding: '34px' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>عندك استفسار عن وحدة؟</div>
            <div style={{ color: '#A9BFD1', fontSize: 13, marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={14} /> رد سريع على واتساب · معاينة في نفس اليوم
            </div>
          </div>
          {wa && <a className="btn btn-wa" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> واتساب</a>}
        </div>
      </div>
      <div style={{ textAlign: 'center', padding: '18px', fontSize: 11.5, color: 'var(--muted)' }}>
        {org?.org_name || 'أملاك'} · إدارة عقارات في الإمارات
      </div>
    </div>
  );
}
