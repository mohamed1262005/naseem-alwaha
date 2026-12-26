import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, BedDouble, Ruler, MessageCircle, Plus, MapPin, MapPinned, Pencil, Upload, Trash2 } from 'lucide-react';
import MapView from '@/components/MapView';
import { supabase } from '@/lib/supabase';
import { usePrefs } from '@/lib/prefs';
import { money } from '@/lib/format';

const IMG_BASE = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/brand/units/`;
const IMGS = ['unit-1.jpg', 'unit-2.jpg', 'unit-3.jpg', 'unit-4.jpg', 'unit-5.jpg', 'unit-6.jpg'];
function photoFor(kind: string, id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  const idx = kind === 'room' ? (h % 3) + 1 : h % IMGS.length;
  return IMG_BASE + IMGS[idx];
}

type Row = {
  kind: 'unit' | 'room';
  id: string; code: string; building: string; area: string; rent: number;
  bedrooms: number | null; size: number | null; status: string;
  tenant: string | null; phone: string | null; contractEnd: string | null;
  lat: number | null; lng: number | null;
};

export default function Units() {
  const { lang } = usePrefs();
  const ar = lang === 'ar';
  const [rows, setRows] = useState<Row[]>([]);
  const [tab, setTab] = useState<'all' | 'vacant' | 'occupied'>('all');
  const [kind, setKind] = useState<'all' | 'unit' | 'room'>('all');
  const [loc, setLoc] = useState<Row | null>(null);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState<Row | null>(null);
  const [ef, setEf] = useState<any>({ title: '', rent: '', bedrooms: '', size: '', amenities: '', visible: true, photos: [] as string[] });
  const [uploading, setUploading] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  async function openEdit(r: Row) {
    const table = r.kind === 'unit' ? 'units' : 'rooms';
    const { data } = await supabase.from(table).select('*').eq('id', r.id).single();
    const d: any = data || {};
    setEf({
      title: d.listing_title || '', rent: d.monthly_rent ?? '', bedrooms: d.bedrooms ?? '',
      size: d.size_sqm ?? '', amenities: (d.amenities || []).join('، '), visible: !!d.listing_visible,
      photos: d.photos || [],
    });
    setSaveMsg(null);
    setEdit(r);
  }

  async function uploadPhotos(files: FileList | null) {
    if (!files || !edit) return;
    setUploading(true);
    const added: string[] = [];
    for (const f of Array.from(files)) {
      const path = `units/${edit.id}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('brand').upload(path, f, { upsert: true });
      if (!error) {
        const { data } = supabase.storage.from('brand').getPublicUrl(path);
        if (data?.publicUrl) added.push(data.publicUrl);
      }
    }
    setEf((v: any) => ({ ...v, photos: [...v.photos, ...added] }));
    setUploading(false);
  }

  async function saveEdit() {
    if (!edit) return;
    setSaving(true);
    const table = edit.kind === 'unit' ? 'units' : 'rooms';
    const patch: any = {
      listing_title: ef.title || null,
      monthly_rent: ef.rent === '' ? null : Number(ef.rent),
      listing_visible: ef.visible,
      photos: ef.photos,
      photo_url: ef.photos[0] || null,
    };
    if (edit.kind === 'unit') {
      patch.bedrooms = ef.bedrooms === '' ? null : Number(ef.bedrooms);
      patch.size_sqm = ef.size === '' ? null : Number(ef.size);
      patch.amenities = ef.amenities ? ef.amenities.split(/[،,]/).map((x: string) => x.trim()).filter(Boolean) : [];
    }
    const { error } = await supabase.from(table).update(patch).eq('id', edit.id);
    setSaving(false);
    if (error) { setSaveMsg(error.message); return; }
    setEdit(null);
    setRows((prev) => prev.map((x) => (x.id === edit.id ? { ...x, rent: Number(patch.monthly_rent || 0) } : x)));
  }

  useEffect(() => {
    (async () => {
      const [{ data: units }, { data: rooms }] = await Promise.all([
        supabase.from('units').select('id, code, monthly_rent, bedrooms, size_sqm, status, buildings(name, area), rooms(id, tenants(id, full_name, phone, status))'),
        supabase.from('rooms').select('id, code, monthly_rent, capacity, status, units(code, buildings(name, area)), tenants(id, full_name, phone, status, contract_end)'),
      ]);
      const out: Row[] = [];
      (units || []).forEach((u: any) => {
        const active = (u.rooms || []).flatMap((r: any) => (r.tenants || []).filter((t: any) => t.status === 'active'));
        out.push({ kind: 'unit', id: u.id, code: u.code, building: u.buildings?.name || '', area: u.buildings?.area || '',
          rent: Number(u.monthly_rent || 0), bedrooms: u.bedrooms, size: u.size_sqm, status: u.status,
          tenant: active[0]?.full_name || null, phone: active[0]?.phone || null, contractEnd: active[0]?.contract_end || null, lat: u.lat ?? null, lng: u.lng ?? null });
      });
      (rooms || []).forEach((r: any) => {
        const t = (r.tenants || []).find((x: any) => x.status === 'active');
        out.push({ kind: 'room', id: r.id, code: r.code, building: r.units?.buildings?.name || '', area: r.units?.buildings?.area || '',
          rent: Number(r.monthly_rent || 0), bedrooms: null, size: null, status: r.status,
          tenant: t?.full_name || null, phone: t?.phone || null, contractEnd: t?.contract_end || null, lat: null, lng: null });
      });
      setRows(out);
    })();
  }, []);

  const shown = useMemo(() => rows.filter((r) => {
    if (kind !== 'all' && r.kind !== kind) return false;
    if (tab === 'vacant' && r.status !== 'vacant') return false;
    if (tab === 'occupied' && r.status !== 'occupied') return false;
    return true;
  }), [rows, tab, kind]);

  const chip = (active: boolean) => `px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors ${
    active ? 'bg-primary-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-accent-400'}`;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-primary-900">{ar ? 'الوحدات والغرف' : 'Units and rooms'}</h1>
          <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
            {ar ? `${shown.length} وحدة · الإيجارات بالدرهم شهرياً` : `${shown.length} units · rent in dirhams per month`}
            <span className="px-1.5 py-0.5 rounded bg-accent-50 text-accent-700 text-[10px] font-semibold border border-accent-200">{ar ? 'بيانات تجريبية' : 'Demo data'}</span>
          </p>
        </div>
        <Link to="/buildings" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold">
          <Plus className="w-4 h-4" /> {ar ? 'وحدة' : 'Unit'}
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <button className={chip(tab === 'all')} onClick={() => setTab('all')}>{ar ? 'الكل' : 'All'}</button>
        <button className={chip(tab === 'vacant')} onClick={() => setTab('vacant')}>{ar ? 'فاضية' : 'Vacant'}</button>
        <button className={chip(tab === 'occupied')} onClick={() => setTab('occupied')}>{ar ? 'مأهولة' : 'Occupied'}</button>
        <span className="w-px bg-gray-200 mx-1" />
        <button className={chip(kind === 'unit')} onClick={() => setKind(kind === 'unit' ? 'all' : 'unit')}>{ar ? 'شقق' : 'Apartments'}</button>
        <button className={chip(kind === 'room')} onClick={() => setKind(kind === 'room' ? 'all' : 'room')}>{ar ? 'غرف' : 'Rooms'}</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {shown.map((r) => (
          <div key={r.kind + r.id} className="group bg-white rounded-2xl border border-gray-100 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden flex flex-col">
            <div className="relative h-36 w-full overflow-hidden bg-primary-950">
              <img src={photoFor(r.kind, r.id)} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              <div className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-primary-950/20 to-transparent" />
              <span className={`absolute top-2 start-2 px-2 py-0.5 text-[10px] font-semibold rounded-full text-white ${r.status === 'vacant' ? 'bg-success-500' : r.status === 'maintenance' ? 'bg-warning-500' : 'bg-primary-900/80 backdrop-blur'}`}>
                {r.status === 'vacant' ? (ar ? 'متاحة' : 'Vacant') : r.status === 'maintenance' ? (ar ? 'صيانة' : 'Maintenance') : (ar ? 'مأهولة' : 'Occupied')}
              </span>
              <div className="absolute bottom-2 start-3 end-3 min-w-0">
                <p className="text-[10.5px] text-surface-300/70">{r.kind === 'unit' ? (ar ? 'شقة' : 'Apartment') : (ar ? 'غرفة' : 'Room')}</p>
                <p className="text-[15px] font-extrabold text-white truncate">{r.building}</p>
              </div>
            </div>

            <div className="p-3 flex flex-col gap-2 flex-1">
              <div className="flex items-baseline justify-between">
                <span className="text-[15px] font-extrabold text-primary-700 tabular-nums">{money(r.rent)}</span>
                <span className="text-[11px] text-gray-400">{ar ? '/ شهر' : '/ month'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-gray-500">
                <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {r.area}</span>
                <span className="inline-flex items-center gap-1"><Building2 className="w-3 h-3" /> {r.code}</span>
                {r.bedrooms != null && <span className="inline-flex items-center gap-1"><BedDouble className="w-3 h-3" /> {r.bedrooms}</span>}
                {r.size != null && <span className="inline-flex items-center gap-1"><Ruler className="w-3 h-3" /> {r.size} م²</span>}
              </div>
              {r.status === 'occupied' && r.contractEnd && (
                <p className="text-[11.5px] text-gray-600">{ar ? 'العقد حتى ' : 'Contract to '}{r.contractEnd}</p>
              )}
              <button onClick={() => openEdit(r)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 hover:text-primary-900">
                <Pencil className="w-3.5 h-3.5" /> {ar ? 'تعديل' : 'Edit'}
              </button>
              {r.kind === 'unit' && (
                <button onClick={() => { setLoc(r); setPin(r.lat && r.lng ? { lat: r.lat, lng: r.lng } : null); }}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${r.lat ? 'text-success-700' : 'text-gray-500 hover:text-primary-900'}`}>
                  <MapPinned className="w-3.5 h-3.5" /> {r.lat ? (ar ? 'الموقع محدد' : 'Location set') : (ar ? 'أضف الموقع' : 'Add location')}
                </button>
              )}
              <div className="pt-2 mt-auto border-t border-gray-100 flex gap-2">
                {r.phone ? (
                  <a href={`https://wa.me/${r.phone.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 bg-[#25D366] text-[#06301A] text-[12px] font-semibold rounded-xl">
                    <MessageCircle className="w-3.5 h-3.5" /> {ar ? 'واتساب' : 'WhatsApp'}
                  </a>
                ) : (
                  <Link to="/buildings" className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 bg-primary-900 text-white text-[12px] font-semibold rounded-xl">
                    {ar ? 'تفاصيل الوحدة' : 'Unit details'}
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {shown.length === 0 && <div className="text-center py-16 text-gray-500 text-sm">{ar ? 'مفيش وحدات بالفلتر ده.' : 'No units match this filter.'}</div>}

      {edit && (
        <div className="fixed inset-0 z-50 bg-primary-950/50 grid place-items-center p-4 overflow-y-auto" onClick={() => setEdit(null)}>
          <div className="w-full max-w-lg bg-white rounded-2xl p-4 my-8" onClick={(e) => e.stopPropagation()}>
            <p className="text-[14px] font-extrabold text-primary-900">{ar ? 'تعديل ' : 'Edit '}{edit.kind === 'unit' ? (ar ? 'الشقة' : 'apartment') : (ar ? 'الغرفة' : 'room')} · {edit.code}</p>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <label className="text-[11px] text-gray-500 col-span-2">{ar ? 'العنوان المعروض' : 'Public title'}
                <input value={ef.title} onChange={(e) => setEf({ ...ef, title: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
              </label>
              <label className="text-[11px] text-gray-500">{ar ? 'الإيجار الشهري (درهم)' : 'Monthly rent (dirhams)'}
                <input type="number" value={ef.rent} onChange={(e) => setEf({ ...ef, rent: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
              </label>
              {edit.kind === 'unit' ? (
                <label className="text-[11px] text-gray-500">{ar ? 'عدد غرف النوم' : 'Bedrooms'}
                  <input type="number" value={ef.bedrooms} onChange={(e) => setEf({ ...ef, bedrooms: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
                </label>
              ) : <div />}
              {edit.kind === 'unit' && (
                <>
                  <label className="text-[11px] text-gray-500">{ar ? 'المساحة (م²)' : 'Size (sqm)'}
                    <input type="number" value={ef.size} onChange={(e) => setEf({ ...ef, size: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
                  </label>
                  <label className="text-[11px] text-gray-500">{ar ? 'المميزات (بينهم فاصلة)' : 'Amenities (comma separated)'}
                    <input value={ef.amenities} onChange={(e) => setEf({ ...ef, amenities: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
                  </label>
                </>
              )}
            </div>
            <label className="mt-3 flex items-center gap-2 text-[12px] text-gray-700">
              <input type="checkbox" checked={ef.visible} onChange={(e) => setEf({ ...ef, visible: e.target.checked })} />
              {ar ? 'ظاهرة في الصفحة العامة' : 'Visible on the public page'}
            </label>

            <div className="mt-3">
              <p className="text-[11px] text-gray-500 mb-1">{ar ? 'الصور' : 'Photos'} ({ef.photos.length})</p>
              <div className="flex flex-wrap gap-2">
                {ef.photos.map((u: string) => (
                  <div key={u} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                    <img src={u} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => setEf({ ...ef, photos: ef.photos.filter((x: string) => x !== u) })} className="absolute top-0.5 end-0.5 w-5 h-5 rounded bg-white/90 grid place-items-center"><Trash2 className="w-3 h-3 text-error-600" /></button>
                  </div>
                ))}
                <label className="w-16 h-16 rounded-lg border border-dashed border-gray-300 grid place-items-center cursor-pointer text-gray-400">
                  <Upload className="w-4 h-4" />
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => uploadPhotos(e.target.files)} />
                </label>
              </div>
              {uploading && <p className="text-[11px] text-gray-500 mt-1">{ar ? 'جاري رفع الصور…' : 'Uploading…'}</p>}
            </div>

            {saveMsg && <p className="text-[11.5px] text-error-600 mt-2">{saveMsg}</p>}
            <div className="flex gap-2 mt-3">
              <button onClick={saveEdit} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold disabled:opacity-60">{saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ' : 'Save')}</button>
              <button onClick={() => setEdit(null)} className="px-4 py-2.5 rounded-xl border border-gray-300 text-[12.5px] font-semibold">{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </div>
        </div>
      )}

      {loc && (
        <div className="fixed inset-0 z-50 bg-primary-950/50 grid place-items-center p-4" onClick={() => setLoc(null)}>
          <div className="w-full max-w-lg bg-white rounded-2xl p-4" onClick={(e) => e.stopPropagation()}>
            <p className="text-[14px] font-extrabold text-primary-900">{ar ? 'موقع الوحدة' : 'Unit location'}</p>
            <p className="text-[11.5px] text-gray-500 mb-2">{loc.building} · {loc.code} — {ar ? 'دوس على الخريطة عند المكان الصح.' : 'Tap the map at the right spot.'}</p>
            <MapView height={320} points={pin ? [{ id: 'pin', lat: pin.lat, lng: pin.lng, label: loc.code }] : []} onPick={(lat, lng) => setPin({ lat, lng })} />
            <p className="text-[11px] text-gray-500 mt-2 tabular-nums" dir="ltr">{pin ? `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}` : '—'}</p>
            <div className="flex gap-2 mt-3">
              <button disabled={!pin || saving} onClick={async () => {
                if (!pin) return;
                setSaving(true);
                await supabase.from('units').update({ lat: pin.lat, lng: pin.lng }).eq('id', loc.id);
                setSaving(false); setLoc(null);
                setRows((prev) => prev.map((x) => (x.id === loc.id ? { ...x, lat: pin.lat, lng: pin.lng } : x)));
              }} className="flex-1 py-2.5 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold disabled:opacity-50">
                {saving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ الموقع' : 'Save location')}
              </button>
              <button onClick={() => setLoc(null)} className="px-4 py-2.5 rounded-xl border border-gray-300 text-[12.5px] font-semibold">{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
