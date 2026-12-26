import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Building2, Users, Wallet, Wrench, MessageCircle, Sparkles,
  Settings as SettingsIcon, Store, LogOut, MoreHorizontal, X,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import { BrandLogo } from './Brand';
import { usePrefs } from '../lib/prefs';
import { t } from '../lib/dict';
import { Moon, Sun, Languages } from 'lucide-react';

const NAV = [
  { group: 'overview', items: [
    { to: '/', key: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { to: '/insights', key: 'insights', label: 'التحليل الذكي', icon: Sparkles },
  ]},
  { group: 'property', items: [
    { to: '/buildings', key: 'buildings', label: 'المباني والوحدات', icon: Building2 },
    { to: '/tenants', key: 'tenants', label: 'المستأجرون', icon: Users },
    { to: '/listings', key: 'listings', label: 'العرض العام', icon: Store },
  ]},
  { group: 'money', items: [
    { to: '/payments', key: 'payments', label: 'الدفعات والفواتير', icon: Wallet },
  ]},
  { group: 'operations', items: [
    { to: '/maintenance', key: 'maintenance', label: 'الصيانة', icon: Wrench },
    { to: '/messages', key: 'messages', label: 'رسائل واتساب', icon: MessageCircle },
  ]},
  { group: 'system', items: [
    { to: '/settings', key: 'settings', label: 'الإعدادات', icon: SettingsIcon },
  ]},
];

const BOTTOM = [
  { to: '/', label: 'الرئيسية', icon: LayoutDashboard },
  { to: '/buildings', label: 'المباني', icon: Building2 },
  { to: '/tenants', label: 'المستأجرون', icon: Users },
  { to: '/payments', label: 'الدفعات', icon: Wallet },
];

export default function Layout() {
  const { profile, signOut, settings } = useAuth();
  const { lang, theme, toggleLang, toggleTheme } = usePrefs();
  const [more, setMore] = useState(false);
  const loc = useLocation();
  const name = profile?.full_name || 'مدير النظام';

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <BrandLogo size={44} />
          <div>
            <div className="brand-name">{settings?.org_name || 'إدارة الأملاك'}</div>
            <div className="brand-sub">{(settings as any)?.org_name_en || 'إدارة العقارات والإيجارات'}</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.group}>
              <div className="nav-group">{t(g.group as any, lang)}</div>
              {g.items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                  <it.icon size={17} />
                  <span>{t(it.key as any, lang)}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            <button className="pref-btn" onClick={toggleLang}><Languages size={13} /> {t('language', lang)}</button>
            <button className="pref-btn" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}</button>
          </div>
          <div className="user-chip">
            <div className="avatar">{initials(name)}</div>
            <div style={{ minWidth: 0 }}>
              <div className="user-name">{name}</div>
              <div className="user-role">حساب الأدمن</div>
            </div>
            <button className="icon-btn" style={{ marginInlineStart: 'auto', background: 'transparent', border: 0, color: '#9DB2C4' }} onClick={signOut} title="خروج">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div className="brand">
            <BrandLogo size={34} rounded={10} />
            <div className="brand-name">{settings?.org_name || 'إدارة الأملاك'}</div>
          </div>
          <button className="icon-btn" style={{ background: 'rgba(255,255,255,.1)', border: 0, color: '#fff' }} onClick={signOut}>
            <LogOut size={16} />
          </button>
        </div>

        <Outlet />

        <nav className="bottomnav">
          {BOTTOM.map((b) => (
            <NavLink key={b.to} to={b.to} end={b.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              <b.icon size={20} />
              <span>{b.label}</span>
            </NavLink>
          ))}
          <button className={['/insights', '/maintenance', '/messages', '/listings', '/settings'].includes(loc.pathname) ? 'active' : ''}
            onClick={() => setMore(true)} style={{ background: 'none', border: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontSize: 10.5, color: 'var(--muted)', fontWeight: 600 }}>
            <MoreHorizontal size={20} />
            <span>المزيد</span>
          </button>
        </nav>

        {more && (
          <div className="backdrop" onClick={() => setMore(false)}>
            <div className="modal" style={{ width: 'min(420px,100%)' }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <div className="card-title">المزيد</div>
                <button className="icon-btn" onClick={() => setMore(false)}><X size={16} /></button>
              </div>
              <div className="modal-body">
                {NAV.flatMap((g) => g.items).filter((i) => !BOTTOM.some((b) => b.to === i.to)).map((i) => (
                  <NavLink key={i.to} to={i.to} className="list-row" style={{ color: 'var(--ink)' }} onClick={() => setMore(false)}>
                    <i.icon size={17} />
                    <span style={{ fontSize: 14 }}>{i.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
