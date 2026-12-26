import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, MapPin, BedDouble, Ruler, Heart, MessageCircle, ArrowRight, ArrowLeft,
  LayoutGrid, Map as MapIcon, Globe, Moon, Sun, Check, X, ListChecks, LogIn, LayoutDashboard, UserRound, Eye,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { usePrefs } from '@/lib/prefs';
import { useAuth } from '@/lib/auth';
import { money, waLink, fmtDateShort } from '@/lib/format';
import { fetchListings, fetchBuildings, createRequest, myRequests, tenantAccount, type Listing, type PubBuilding, type MyRequest, type TenantAccount } from '@/lib/publicApi';
import MapView from '@/components/MapView';

const IMG_BASE = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/brand/units/`;
const IMGS = ['unit-1.jpg', 'unit-2.jpg', 'unit-3.jpg', 'unit-4.jpg', 'unit-5.jpg', 'unit-6.jpg'];
function fallbackPhoto(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return IMG_BASE + IMGS[h % IMGS.length];
}
function daysUntil(d?: string | null): number {
  if (!d) return 9999;
  return Math.round((new Date(d).getTime() - Date.now()) / 86400000);
}
function loadSaved(): string[] {
  try { return JSON.parse(localStorage.getItem('nw_saved') || '[]'); } catch { return []; }
}

export default function PublicSite() {
  const { lang, theme, toggleLang, toggleTheme } = usePrefs();
  const { session } = useAuth();
  const ar = lang === 'ar';
  const L = (a: string, b: string) => (ar ? a : b);

  const [listings, setListings] = useState<Listing[]>([]);
  const [buildings, setBuildings] = useState<PubBuilding[]>([]);
  const [wa, setWa] = useState('971563099935');
  const [orgName, setOrgName] = useState('نسيم الواحة للعقارات');
  const [orgEn, setOrgEn] = useState('NASEEM AL WAHA REAL-ESTATE L.L.C.');
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<'list' | 'map' | 'saved' | 'mine' | 'account'>('list');
  const [acctPhone, setAcctPhone] = useState(localStorage.getItem('nw_phone') || '');
  const [acct, setAcct] = useState<TenantAccount | null>(null);
  const [acctErr, setAcctErr] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>(loadSaved());
  const [q, setQ] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const [beds, setBeds] = useState('');
  const [bld, setBld] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  const [askOpen, setAskOpen] = useState<Listing | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const [askDone, setAskDone] = useState<string | null>(null);
  const [askErr, setAskErr] = useState<string | null>(null);

  const [minePhone, setMinePhone] = useState(localStorage.getItem('nw_phone') || '');
  const [mine, setMine] = useState<MyRequest[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [ls, bs] = await Promise.all([fetchListings(), fetchBuildings()]);
        setListings(ls); setBuildings(bs);
      } catch { /* keep empty */ }
      const { data: s } = await supabase.from('settings').select('org_name, org_name_en, logo_url, whatsapp_number').limit(1).maybeSingle();
      if (s) {
        setOrgName(s.org_name || orgName);
        setOrgEn((s as any).org_name_en || orgEn);
        setLogo((s as any).logo_url || null);
        if (s.whatsapp_number) setWa(String(s.whatsapp_number).replace(/\D/g, ''));
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { localStorage.setItem('nw_saved', JSON.stringify(saved)); }, [saved]);

  const open = openId ? listings.find((x) => x.id === openId) || null : null;

  const filtered = useMemo(() => listings.filter((x) => {
    if (onlyAvailable && !x.available && daysUntil(x.free_soon) > 75) return false;
    if (bld && x.building_id !== bld) return false;
    if (maxRent && Number(x.rent) > Number(maxRent)) return false;
    if (beds && String(x.bedrooms || '') !== beds) return false;
    if (q.trim()) {
      const hay = `${x.title} ${x.building_name} ${x.area} ${x.city}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  }), [listings, q, maxRent, beds, bld, onlyAvailable]);

  const similar = useMemo(() => {
    if (!open) return [];
    return listings
      .filter((x) => x.id !== open.id && x.available && (x.building_id === open.building_id || Math.abs(Number(x.rent) - Number(open.rent)) < Number(open.rent) * 0.35))
      .slice(0, 3);
  }, [open, listings]);

  async function submitAsk() {
    if (!askOpen) return;
    setSending(true); setAskErr(null);
    try {
      await createRequest({
        unitId: askOpen.kind === 'unit' ? askOpen.id : null,
        roomId: askOpen.kind === 'room' ? askOpen.id : null,
        name: form.name, phone: form.phone, email: form.email, message: form.message,
      });
      localStorage.setItem('nw_phone', form.phone);
      setMinePhone(form.phone);
      setAskDone(L('تم إرسال طلبك. المدير هيراجعه ويتواصل معاك على نفس الرقم.', 'Request sent. The manager will review it and contact you on that number.'));
      setForm({ name: '', phone: '', email: '', message: '' });
    } catch (e: any) {
      const m = String(e?.message || '');
      setAskErr(m.includes('name') ? L('اكتب اسمك.', 'Enter your name.') : m.includes('phone') ? L('اكتب رقم موبايل صح.', 'Enter a valid phone number.') : L('مش قادر أبعت الطلب، جرب تاني.', 'Could not send the request, try again.'));
    }
    setSending(false);
  }

  async function loadMine(phone: string) {
    if (!phone) return;
    localStorage.setItem('nw_phone', phone);
    try { setMine(await myRequests(phone)); } catch { setMine([]); }
  }

  const chip = (active: boolean) => `px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors ${
    active ? 'bg-primary-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-accent-400'}`;

  const Card = ({ x }: { x: Listing }) => {
    const isSaved = saved.includes(`${x.kind}:${x.id}`);
    return (
      <div className="group bg-white rounded-[20px] border border-accent-200/60 shadow-[0_1px_2px_rgba(16,28,40,.04)] hover:shadow-card-hover transition-all duration-300 overflow-hidden flex flex-col">
        <div className="relative aspect-square overflow-hidden bg-primary-950">
          <img src={x.photo_url || fallbackPhoto(x.id)} alt={x.title} onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackPhoto(x.id); }}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-950/80 via-primary-950/10 to-transparent" />
          <span className={`absolute top-2 start-2 px-2 py-0.5 text-[10px] font-semibold rounded-full ${x.available ? 'bg-success-500 text-white' : daysUntil(x.free_soon) <= 75 ? 'bg-accent-500 text-primary-950' : 'bg-primary-900/85 text-white'}`}>
            {x.available ? L('متاحة', 'Available') : daysUntil(x.free_soon) <= 75 ? L('هتفضى قريباً', 'Free soon') : L('مؤجرة', 'Rented')}
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); setSaved((s) => (isSaved ? s.filter((i) => i !== `${x.kind}:${x.id}`) : [...s, `${x.kind}:${x.id}`])); }}
            aria-label={L('حفظ', 'Save')}
            className="absolute top-2 end-2 w-7 h-7 rounded-full bg-white/90 grid place-items-center">
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-error-500 text-error-500' : 'text-gray-600'}`} />
          </button>
          <div className="absolute bottom-2 start-3 end-3">
            <p className="text-[12.5px] font-extrabold text-white truncate">{x.title}</p>
            <p className="text-[10px] text-white/70 truncate">{x.building_name}</p>
          </div>
        </div>
        <div className="p-2.5 flex flex-col gap-1.5 flex-1">
          <div className="flex items-baseline gap-1 min-w-0">
            {x.available || daysUntil(x.free_soon) <= 75 ? (
              <>
                <span className="text-[14px] font-extrabold text-primary-900 tabular-nums leading-none">{money(x.rent)}</span>
                <span className="text-[10px] text-gray-400">{L('شهرياً', '/mo')}</span>
              </>
            ) : <span className="text-[11px] font-semibold text-gray-500">{L('السعر عند الاستفسار', 'Price on enquiry')}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-gray-500">
            {x.bedrooms != null && <span className="inline-flex items-center gap-1"><BedDouble className="w-3 h-3" /> {x.bedrooms}</span>}
            {x.size_sqm != null && <span className="inline-flex items-center gap-1"><Ruler className="w-3 h-3" /> {x.size_sqm} م²</span>}
            <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {x.city}</span>
          </div>
          <button onClick={() => { setOpenId(x.id); window.scrollTo(0, 0); }} className="mt-auto w-full h-9 rounded-full bg-primary-900 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> {L('التفاصيل', 'Details')}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-surface-200" dir={ar ? 'rtl' : 'ltr'}>
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-3 h-14 flex items-center gap-2.5">
          <button onClick={() => { setView('list'); setOpenId(null); }} className="flex items-center gap-2 min-w-0">
            {logo
              ? <img src={logo} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
              : <div className="w-10 h-10 rounded-full bg-primary-900 shrink-0" />}
            <span className="text-start leading-tight min-w-0">
              <span className="block text-[15px] font-extrabold text-primary-900 truncate">{orgName}</span>
              <span className="block text-[9px] tracking-[0.08em] text-accent-600 truncate">{orgEn}</span>
            </span>
          </button>
          <div className="flex-1" />
          <button onClick={() => setView('saved')} className="relative w-9 h-9 grid place-items-center">
            <Heart className="w-[18px] h-[18px] text-gray-700" />
            {saved.length > 0 && <span className="absolute top-0 end-0 min-w-4 h-4 px-1 rounded-full bg-error-500 text-white text-[9px] grid place-items-center">{saved.length}</span>}
          </button>
          <button onClick={() => { setView('mine'); loadMine(minePhone); }} className="w-9 h-9 grid place-items-center"><ListChecks className="w-[18px] h-[18px] text-gray-700" /></button>
          <button onClick={() => setView('account')} className="w-9 h-9 grid place-items-center"><UserRound className="w-[18px] h-[18px] text-gray-700" /></button>
          <button onClick={toggleLang} className="h-8 px-2 rounded-full border border-gray-200 text-[11px] font-bold text-gray-700 shrink-0">{ar ? 'EN' : 'ع'}</button>
          <button onClick={toggleTheme} className="w-8 h-8 grid place-items-center rounded-full border border-gray-200 shrink-0">{theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}</button>
          {session ? (
            <Link to="/" className="h-8 px-3 rounded-full bg-primary-900 text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0"><LayoutDashboard className="w-3.5 h-3.5" />{L('لوحة التحكم', 'Dashboard')}</Link>
          ) : (
            <Link to="/login" className="h-8 px-3 rounded-full bg-primary-900 text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0"><LogIn className="w-3.5 h-3.5" />{L('دخول', 'Sign in')}</Link>
          )}
        </div>
        <div className="max-w-6xl mx-auto px-3 pb-2.5 flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('ابحث بمنطقة أو مبنى', 'Search area or building')}
              className="w-full ps-9 pe-9 py-2.5 rounded-full bg-surface-200 text-gray-900 text-[12.5px] border border-gray-200" />
            <button onClick={() => setView('map')} className="absolute top-1/2 -translate-y-1/2 end-2.5 w-6 h-6 grid place-items-center rounded-full bg-primary-900">
              <MapIcon className="w-3.5 h-3.5 text-white" />
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div className="max-w-6xl mx-auto px-4 py-4">
          <button onClick={() => setOpenId(null)} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gray-600 mb-3">
            <ArrowRight className="w-4 h-4" /> {L('رجوع للنتائج', 'Back to results')}
          </button>
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-2xl overflow-hidden border border-gray-200 bg-primary-950">
                <img src={open.photo_url || fallbackPhoto(open.id)} alt={open.title} className="w-full h-64 sm:h-80 object-cover" />
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-extrabold text-primary-900">{open.title}</h1>
                    <p className="text-[12.5px] text-gray-500 mt-0.5">{open.building_name} · {open.area} · {open.city}</p>
                  </div>
                  <div className="text-end">
                    {open.available || daysUntil(open.free_soon) <= 75 ? (
                      <>
                        <p className="text-lg font-extrabold text-primary-700 tabular-nums">{money(open.rent)}</p>
                        <p className="text-[11px] text-gray-400">{L('/ شهر', '/ month')}</p>
                      </>
                    ) : (
                      <p className="text-[12.5px] font-semibold text-gray-500">{L('السعر عند الاستفسار', 'Price on enquiry')}</p>
                    )}
                  </div>
                </div>
                {open.description && <p className="text-[13px] text-gray-700 leading-relaxed mt-3">{open.description}</p>}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(open.amenities || []).map((a) => (
                    <span key={a} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-accent-50 border border-accent-200 text-[11.5px] text-accent-800"><Check className="w-3 h-3" />{a}</span>
                  ))}
                </div>
                {!open.available && daysUntil(open.free_soon) <= 75 && (
                  <p className="mt-3 text-[12px] font-semibold text-accent-800 bg-accent-50 border border-accent-200 rounded-xl px-3 py-2">
                    {L('العقد الحالي ينتهي ', 'Current tenancy ends ')}{fmtDateShort(open.free_soon)} — {L('متاحة للحجز من دلوقتي.', 'can be reserved now.')}
                  </p>
                )}
                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('غرف نوم', 'Bedrooms')}</p><p className="text-[13px] font-bold text-primary-900">{open.bedrooms ?? '—'}</p></div>
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('المساحة', 'Size')}</p><p className="text-[13px] font-bold text-primary-900">{open.size_sqm ?? '—'} م²</p></div>
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('الحالة', 'Status')}</p><p className="text-[13px] font-bold text-primary-900">{open.available ? L('متاحة', 'Available') : L('مؤجرة', 'Rented')}</p></div>
                </div>
              </div>
              {open.lat && open.lng && (
                <div className="bg-white rounded-2xl border border-gray-200 p-3">
                  <p className="text-[12.5px] font-bold text-primary-900 mb-2">{L('الموقع على الخريطة', 'Location')}</p>
                  <MapView points={[{ id: open.id, lat: open.lat, lng: open.lng, label: open.title, sub: open.building_name }]} height={260} />
                </div>
              )}
              {similar.length > 0 && (
                <div>
                  <p className="text-[13px] font-bold text-primary-900 mb-2">{L('وحدات مشابهة قريبة', 'Similar units nearby')}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">{similar.map((s) => <Card key={s.id} x={s} />)}</div>
                </div>
              )}
            </div>

            <div className="space-y-3 lg:sticky lg:top-20 self-start">
              <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
                <button onClick={() => { setAskOpen(open); setAskDone(null); setAskErr(null); }} disabled={!open.available}
                  className="w-full py-2.5 rounded-xl bg-accent-500 text-primary-950 text-[13px] font-extrabold disabled:opacity-50">
                  {L('أنا عايز أستأجر', 'I want to rent this')}
                </button>
                <a href={waLink(wa, L(`مرحباً، مهتم بـ${open.title} — ${open.building_name}، ${money(open.rent)} شهرياً.`, `Hello, I am interested in ${open.title} — ${open.building_name}, ${money(open.rent)} per month.`))}
                  target="_blank" rel="noreferrer"
                  className="w-full py-2.5 rounded-xl bg-[#25D366] text-[#06301A] text-[13px] font-bold inline-flex items-center justify-center gap-2">
                  <MessageCircle className="w-4 h-4" /> {L('واتساب', 'WhatsApp')}
                </a>
                <p className="text-[10.5px] text-gray-500 text-center pt-1">{L('الطلب يوصل للإدارة مباشرة من غير ما تسيب التطبيق.', 'The request goes straight to the manager, without leaving the app.')}</p>
              </div>
            </div>
          </div>
        </div>
      ) : view === 'map' ? (
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg font-extrabold text-primary-900">{L('الخريطة', 'Map')}</h1>
            <button onClick={() => setView('list')} className={chip(false)}>{L('قائمة', 'List')}</button>
          </div>
          <MapView height={460} points={buildings.filter((b) => b.lat && b.lng).map((b) => ({
            id: b.id, lat: b.lat as number, lng: b.lng as number, label: b.name, sub: `${b.available} ${L('متاحة', 'available')} · ${b.area}`,
          }))} />
          <div className="grid sm:grid-cols-3 gap-3 mt-3">
            {buildings.map((b) => (
              <button key={b.id} onClick={() => { setBld(b.id); setView('list'); }} className="text-start bg-white rounded-2xl border border-gray-200 p-3 hover:border-accent-400">
                <p className="text-[13px] font-bold text-primary-900">{b.name}</p>
                <p className="text-[11.5px] text-gray-500">{b.area} · {b.available} {L('وحدة متاحة', 'available')}</p>
                {b.rent_from && <p className="text-[12px] font-semibold text-primary-700 mt-1">{L('من ', 'from ')}{money(b.rent_from)}</p>}
              </button>
            ))}
          </div>
        </div>
      ) : view === 'account' ? (
        <div className="max-w-3xl mx-auto px-4 py-5">
          <h1 className="text-lg font-extrabold text-primary-900 mb-1">{L('حسابي', 'My account')}</h1>
          <p className="text-[12px] text-gray-500 mb-3">{L('شوف عقدك ومدفوعاتك — للقراءة فقط.', 'Your contract and payments — read only.')}</p>
          <div className="flex gap-2 mb-4">
            <input value={acctPhone} onChange={(e) => setAcctPhone(e.target.value)} placeholder="+971 50 000 0000" dir="ltr"
              className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-[13px] bg-white" />
            <button onClick={async () => {
              setAcctErr(null); setAcct(null);
              try {
                const a = await tenantAccount(acctPhone);
                localStorage.setItem('nw_phone', acctPhone);
                if (!a?.tenant) setAcctErr(L('مفيش عقد بالرقم ده.', 'No tenancy for this number.'));
                else setAcct(a);
              } catch { setAcctErr(L('مش قادر أجيب البيانات، جرب تاني.', 'Could not load the data, try again.')); }
            }} className="px-4 py-2 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold">{L('عرض', 'Show')}</button>
          </div>
          {acctErr && <p className="text-[12.5px] text-gray-500">{acctErr}</p>}
          {acct?.tenant && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-gray-200 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[14px] font-extrabold text-primary-900">{acct.tenant.name}</p>
                    <p className="text-[11.5px] text-gray-500">{acct.tenant.building} · {acct.tenant.unit} · {acct.tenant.room}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${acct.tenant.status === 'active' ? 'bg-success-50 text-success-700' : 'bg-gray-100 text-gray-600'}`}>
                    {acct.tenant.status === 'active' ? L('عقد ساري', 'Active') : L('منتهي', 'Ended')}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-center">
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('من', 'From')}</p><p className="text-[12px] font-bold text-primary-900">{fmtDateShort(acct.tenant.start)}</p></div>
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('إلى', 'To')}</p><p className="text-[12px] font-bold text-primary-900">{fmtDateShort(acct.tenant.end)}</p></div>
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('الإيجار', 'Rent')}</p><p className="text-[12px] font-bold text-primary-900">{money(acct.tenant.rent)}</p></div>
                  <div className="rounded-xl bg-surface-100 py-2"><p className="text-[10.5px] text-gray-500">{L('التأمين', 'Deposit')}</p><p className="text-[12px] font-bold text-primary-900">{money(acct.tenant.deposit)}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="rounded-xl bg-success-50 py-2 text-center"><p className="text-[10.5px] text-success-700">{L('إجمالي المدفوع', 'Total paid')}</p><p className="text-[13px] font-extrabold text-success-700">{money(acct.paid_total)}</p></div>
                  <div className="rounded-xl bg-error-50 py-2 text-center"><p className="text-[10.5px] text-error-700">{L('المتبقي', 'Outstanding')}</p><p className="text-[13px] font-extrabold text-error-700">{money(acct.due_total)}</p></div>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <table className="w-full text-[12.5px]">
                  <thead><tr className="text-gray-500 text-[11px] border-b border-gray-200 bg-surface-100">
                    <th className="text-start px-3 py-2 font-medium">{L('الشهر', 'Month')}</th>
                    <th className="text-end px-3 py-2 font-medium">{L('المبلغ', 'Amount')}</th>
                    <th className="text-end px-3 py-2 font-medium">{L('المدفوع', 'Paid')}</th>
                    <th className="text-start px-3 py-2 font-medium">{L('الحالة', 'Status')}</th>
                  </tr></thead>
                  <tbody>
                    {acct.invoices.map((i) => (
                      <tr key={i.period} className="border-b border-gray-100 last:border-0">
                        <td className="px-3 py-2">{fmtDateShort(i.period)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{money(i.amount)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{money(i.paid)}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${i.status === 'paid' ? 'bg-success-50 text-success-700' : i.status === 'late' ? 'bg-error-50 text-error-700' : 'bg-warning-50 text-warning-700'}`}>
                            {i.status === 'paid' ? L('مدفوع', 'Paid') : i.status === 'late' ? L('متأخر', 'Late') : i.status === 'partial' ? L('جزئي', 'Partial') : L('غير مدفوع', 'Unpaid')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10.5px] text-gray-500">{L('الشاشة دي للقراءة فقط. أي تعديل بيتم من الإدارة.', 'This screen is read only. Changes are made by the management.')}</p>
            </div>
          )}
        </div>
      ) : view === 'mine' ? (
        <div className="max-w-3xl mx-auto px-4 py-5">
          <h1 className="text-lg font-extrabold text-primary-900 mb-1">{L('طلباتي', 'My requests')}</h1>
          <p className="text-[12px] text-gray-500 mb-3">{L('اكتب نفس الرقم اللي بعت بيه الطلب.', 'Enter the phone number you used for the request.')}</p>
          <div className="flex gap-2 mb-4">
            <input value={minePhone} onChange={(e) => setMinePhone(e.target.value)} placeholder="+971 50 000 0000" dir="ltr"
              className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-[13px] bg-white" />
            <button onClick={() => loadMine(minePhone)} className="px-4 py-2 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold">{L('عرض', 'Show')}</button>
          </div>
          {mine.length === 0 ? (
            <p className="text-[12.5px] text-gray-500">{L('مفيش طلبات بالرقم ده.', 'No requests for this number.')}</p>
          ) : (
            <div className="space-y-2">
              {mine.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-primary-900">{r.title} · {r.building_name}</p>
                    <p className="text-[11.5px] text-gray-500">{fmtDateShort(r.created_at)} · {money(r.rent)}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-[11px] font-semibold ${
                    r.status === 'pending' ? 'bg-warning-50 text-warning-700' : r.status === 'approved' ? 'bg-primary-50 text-primary-700' : r.status === 'rented' ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700'}`}>
                    {r.status === 'pending' ? L('قيد المراجعة', 'Pending') : r.status === 'approved' ? L('تمت الموافقة', 'Approved') : r.status === 'rented' ? L('تم التأجير', 'Rented') : L('مرفوض', 'Rejected')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : view === 'saved' ? (
        <div className="max-w-6xl mx-auto px-4 py-5">
          <h1 className="text-lg font-extrabold text-primary-900 mb-3">{L('المحفوظات', 'Saved units')}</h1>
          {saved.length === 0 ? <p className="text-[12.5px] text-gray-500">{L('لسه محفظتش وحدات.', 'Nothing saved yet.')}</p> : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
              {listings.filter((x) => saved.includes(`${x.kind}:${x.id}`)).map((x) => <Card key={x.id} x={x} />)}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="max-w-6xl mx-auto px-3 pt-3 lg:pt-5">
            <div className="relative overflow-hidden rounded-[24px] bg-primary-900 shadow-card">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800" />
              <div className="absolute -top-24 -end-24 w-80 h-80 rounded-full bg-accent-500/15" />
              <div className="relative grid lg:grid-cols-[1.05fr_1fr] items-stretch">
                <div className="p-4 sm:p-6 lg:p-9 flex flex-col justify-center">
                  <div className="flex items-center gap-3">
                    {logo
                      ? <img src={logo} alt="" className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl object-cover ring-1 ring-accent-500/40" />
                      : <div className="w-14 h-14 rounded-2xl bg-accent-500/20" />}
                    <div className="min-w-0">
                      <p className="text-[15px] lg:text-[17px] font-extrabold text-white leading-tight">{orgName}</p>
                      <p className="text-[9px] lg:text-[10px] tracking-[0.1em] text-accent-300 leading-tight mt-0.5">{orgEn}</p>
                    </div>
                  </div>
                  <h1 className="mt-4 lg:mt-6 text-[22px] sm:text-3xl lg:text-[38px] font-extrabold text-white leading-[1.15]">
                    {L('سكن مرتّب في مواقع قريبة من كل حاجة', 'Well-kept homes close to everything')}
                  </h1>
                  <p className="mt-2 lg:mt-3 text-[12px] lg:text-[14px] text-surface-300/80 leading-relaxed max-w-[46ch]">
                    {L('شقق وغرف مفروشة بإيجار شهري واضح، مع متابعة الصيانة والدفعات. اختار الوحدة اللي تناسبك وكلّمنا على واتساب في نفس اللحظة.', 'Furnished apartments and rooms with clear monthly rent, maintenance and payments handled. Pick a unit and message us on WhatsApp.')}
                  </p>
                  <div className="mt-4 lg:mt-6 grid grid-cols-2 gap-2 lg:max-w-sm">
                    <button onClick={() => { setView('list'); setTimeout(() => document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
                      className="h-11 rounded-full bg-accent-500 text-primary-950 text-[12.5px] font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-accent-400 transition-colors">
                      <LayoutGrid className="w-4 h-4" /> {L('تصفح الوحدات', 'Browse units')}
                    </button>
                    <a href={waLink(wa, L('مرحباً، عايز أستفسر عن وحدات للإيجار.', 'Hello, I would like to ask about a rental unit.'))} target="_blank" rel="noreferrer"
                      className="h-11 rounded-full border border-accent-500/60 text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-white/5 transition-colors">
                      <MessageCircle className="w-4 h-4" /> {L('واتساب', 'WhatsApp')}
                    </a>
                  </div>
                </div>
                <div className="relative hidden lg:block min-h-[340px]">
                  <img src={listings[0]?.photo_url || (IMG_BASE + IMGS[0])} alt="" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-l from-primary-950/20 via-primary-950/40 to-primary-900" />
                  <div className="absolute bottom-4 end-4 bg-white/95 backdrop-blur rounded-2xl px-3.5 py-2.5 shadow-lg">
                    <p className="text-[10px] text-gray-500">{L('وحدات متاحة الآن', 'Available now')}</p>
                    <p className="text-[20px] font-extrabold text-primary-900 leading-none tabular-nums">{listings.filter((x) => x.available).length}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div id="listings" className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
              <button onClick={() => setBld('')} className={chip(bld === '')}>{L('كل المباني', 'All buildings')}</button>
              {buildings.map((b) => <button key={b.id} onClick={() => setBld(b.id)} className={chip(bld === b.id)}>{b.name}</button>)}
              <span className="w-px bg-gray-300 mx-1 shrink-0" />
              <select value={maxRent} onChange={(e) => setMaxRent(e.target.value)} className="px-3 py-1.5 rounded-full text-[12px] font-semibold bg-white border border-gray-200">
                <option value="">{L('أي إيجار', 'Any rent')}</option>
                <option value="2000">{L('حتى 2,000 درهم', 'up to 2,000 dirhams')}</option>
                <option value="4000">{L('حتى 4,000 درهم', 'up to 4,000 dirhams')}</option>
                <option value="7000">{L('حتى 7,000 درهم', 'up to 7,000 dirhams')}</option>
              </select>
              <select value={beds} onChange={(e) => setBeds(e.target.value)} className="px-3 py-1.5 rounded-full text-[12px] font-semibold bg-white border border-gray-200">
                <option value="">{L('أي عدد غرف', 'Any bedrooms')}</option>
                <option value="1">{L('غرفة واحدة', '1 bedroom')}</option>
                <option value="2">{L('غرفتين', '2 bedrooms')}</option>
                <option value="3">{L('3 غرف', '3 bedrooms')}</option>
              </select>
              <button onClick={() => setOnlyAvailable((v) => !v)} className={chip(onlyAvailable)}>{L('المتاح فقط', 'Available only')}</button>
            </div>

            <div className="flex items-center justify-between mb-3">
              <p className="text-[12px] text-gray-500">{filtered.length} {L('وحدة', 'units')}</p>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setView('list')} className={chip(true)}>{L('قائمة', 'List')}</button>
                <button onClick={() => setView('map')} className={chip(false)}>{L('خريطة', 'Map')}</button>
              </div>
            </div>

            {loading ? <p className="text-[13px] text-gray-500">{L('جاري التحميل…', 'Loading…')}</p> : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-4">
                {filtered.map((x) => <Card key={x.id} x={x} />)}
              </div>
            )}
            {!loading && filtered.length === 0 && <p className="text-[13px] text-gray-500 py-10 text-center">{L('مفيش وحدات بالفلتر ده.', 'No units match this filter.')}</p>}
          </div>
        </>
      )}

      <footer className="mt-8 border-t border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {logo ? <img src={logo} alt="" className="w-7 h-7 object-contain" /> : null}
            <div>
              <p className="text-[12px] font-bold text-primary-900">{orgName}</p>
              <p className="text-[9px] tracking-wide text-gray-500">{orgEn}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] text-gray-500">
            <span>{L('بيانات تجريبية', 'Demo data')}</span>
            <a href={waLink(wa, L('مرحباً، عايز أستفسر عن وحدات للإيجار.', 'Hello, I would like to ask about a rental unit.'))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary-900">
              <MessageCircle className="w-3.5 h-3.5" /> <span dir="ltr">+971 56 309 9935</span>
            </a>
          </div>
        </div>
      </footer>

      {askOpen && (
        <div className="fixed inset-0 z-50 bg-primary-950/50 grid place-items-center p-4" onClick={() => setAskOpen(null)}>
          <div className="w-full max-w-sm bg-white rounded-2xl p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-[14px] font-extrabold text-primary-900">{L('طلب استئجار', 'Rental request')}</p>
                <p className="text-[11.5px] text-gray-500">{askOpen.title} · {askOpen.building_name}</p>
              </div>
              <button onClick={() => setAskOpen(null)} className="w-7 h-7 grid place-items-center rounded-lg hover:bg-gray-100"><X className="w-4 h-4" /></button>
            </div>
            {askDone ? (
              <div className="py-4 text-center">
                <div className="w-10 h-10 rounded-full bg-success-50 text-success-700 grid place-items-center mx-auto mb-2"><Check className="w-5 h-5" /></div>
                <p className="text-[12.5px] text-gray-700">{askDone}</p>
                <button onClick={() => { setAskOpen(null); setView('mine'); loadMine(minePhone); }} className="mt-3 w-full py-2 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold">{L('متابعة الطلب', 'Track request')}</button>
              </div>
            ) : (
              <div className="space-y-2">
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={L('الاسم', 'Name')} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-[13px]" />
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={L('رقم الموبايل', 'Phone number')} dir="ltr" className="w-full px-3 py-2 rounded-xl border border-gray-300 text-[13px]" />
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder={L('الإيميل (اختياري)', 'Email (optional)')} dir="ltr" className="w-full px-3 py-2 rounded-xl border border-gray-300 text-[13px]" />
                <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={L('ملاحظة (اختياري)', 'Note (optional)')} rows={2} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-[13px]" />
                {askErr && <p className="text-[11.5px] text-error-600">{askErr}</p>}
                <button onClick={submitAsk} disabled={sending} className="w-full py-2.5 rounded-xl bg-accent-500 text-primary-950 text-[13px] font-extrabold disabled:opacity-60">
                  {sending ? L('جاري الإرسال…', 'Sending…') : L('إرسال الطلب', 'Send request')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
