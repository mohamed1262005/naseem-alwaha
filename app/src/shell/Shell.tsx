import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Building2, Users, Wallet, Wrench, MessageCircle, Sparkles,
  Inbox, Settings as SettingsIcon, Store, LogOut, Menu, X, Moon, Sun, Globe, MoreHorizontal,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/prefs';
import { t } from '@/lib/dict';
import { BrandLogo } from '@/components/Brand';

const NAV = [
  { group: 'overview', items: [
    { to: '/', key: 'dashboard', icon: LayoutDashboard },
    { to: '/insights', key: 'insights', icon: Sparkles },
    { to: '/assistant', key: 'assistant', icon: MessageCircle },
  ]},
  { group: 'property', items: [
    { to: '/units', key: 'units', icon: Building2 },
    { to: '/buildings', key: 'buildings', icon: Store },
    { to: '/requests', key: 'requests', icon: Inbox },
    { to: '/tenants', key: 'tenants', icon: Users },
    { to: '/listings', key: 'listings', icon: Store },
  ]},
  { group: 'money', items: [
    { to: '/payments', key: 'payments', icon: Wallet },
  ]},
  { group: 'operations', items: [
    { to: '/maintenance', key: 'maintenance', icon: Wrench },
    { to: '/messages', key: 'messages', icon: MessageCircle },
  ]},
  { group: 'system', items: [
    { to: '/settings', key: 'settings', icon: SettingsIcon },
  ]},
];

const BOTTOM = [
  { to: '/', key: 'home_short', icon: LayoutDashboard },
  { to: '/buildings', key: 'buildings_short', icon: Building2 },
  { to: '/tenants', key: 'tenants_short', icon: Users },
  { to: '/payments', key: 'payments_short', icon: Wallet },
];

export default function Shell() {
  const { profile, signOut, settings } = useAuth();
  const { lang, theme, toggleLang, toggleTheme } = usePrefs();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const name = profile?.full_name || (lang === 'ar' ? 'مدير النظام' : 'Administrator');

  const nav = (
    <>
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo size={40} rounded={12} />
          <div className="min-w-0">
            <p className="text-surface-50 font-bold text-[15px] leading-tight truncate">{settings?.org_name || (lang === 'ar' ? 'إدارة الأملاك' : 'Property management')}</p>
            <p className="text-surface-300/70 text-[10px] tracking-wide truncate">{(settings as any)?.org_name_en || ''}</p>
          </div>
        </div>
        <button onClick={() => setOpen(false)} className="md:hidden p-2 text-surface-200/70 hover:text-white rounded-lg">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV.map((g) => (
          <div key={g.group} className="mb-2">
            <p className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.12em] text-surface-300/50">{t(g.group as any, lang)}</p>
            {g.items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all ${
                  isActive ? 'bg-accent-500/15 text-white ring-1 ring-accent-500/35' : 'text-surface-200/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <it.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(it.key as any, lang)}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <button onClick={toggleLang} className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-surface-100 text-[11.5px] font-semibold border border-white/10">
            <Globe className="w-3.5 h-3.5" /> {t('language', lang)}
          </button>
          <button onClick={toggleTheme} className="px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-surface-100 border border-white/10">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
        <div className="flex items-center gap-3 px-2 py-2 mb-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center text-primary-950 text-sm font-bold shrink-0">
            {(name || 'A').slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-white truncate">{name}</p>
            <p className="text-[11px] text-surface-300/60 truncate">{t('admin_account', lang)}</p>
          </div>
        </div>
        <button onClick={signOut} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-red-300 hover:bg-red-500/10 transition-colors">
          <LogOut className="w-4 h-4" /> {t('sign_out', lang)}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-surface-200 flex" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-primary-950 text-white sticky top-0 h-screen">{nav}</aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 bg-primary-950 text-white flex flex-col">{nav}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden sticky top-0 z-40 flex items-center justify-between gap-3 px-4 py-3 bg-primary-950 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={32} rounded={9} />
            <span className="font-bold text-[14px] truncate">{settings?.org_name || (lang === 'ar' ? 'إدارة الأملاك' : 'Property management')}</span>
          </div>
          <button onClick={() => setOpen(true)} className="p-2 rounded-lg bg-white/10"><Menu className="w-5 h-5" /></button>
        </header>

        <main className="flex-1 pb-20 md:pb-0"><Outlet /></main>

        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-white/95 backdrop-blur border-t border-surface-400 pb-[env(safe-area-inset-bottom)]">
          {BOTTOM.map((b) => (
            <NavLink key={b.to} to={b.to} end={b.to === '/'} className={({ isActive }) => `flex flex-col items-center gap-1 py-2 text-[10px] font-semibold whitespace-nowrap ${isActive ? 'text-primary-900' : 'text-gray-500'}`}>
              <b.icon className="w-5 h-5" />
              {t(b.key as any, lang)}
            </NavLink>
          ))}
          <button onClick={() => setOpen(true)} className={`flex flex-col items-center gap-1 py-2 text-[10px] font-semibold whitespace-nowrap ${['/insights','/maintenance','/messages','/listings','/settings'].includes(loc.pathname) ? 'text-primary-900' : 'text-gray-500'}`}>
            <MoreHorizontal className="w-5 h-5" />
            {t('more', lang)}
          </button>
        </nav>
      </div>
    </div>
  );
}
