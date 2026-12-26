import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Check, X, KeyRound, Inbox } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { usePrefs } from '@/lib/prefs';
import { money, fmtDateShort, waLink, todayISO, addMonths } from '@/lib/format';
import MapView from '@/components/MapView';

type Req = {
  id: string; name: string; phone: string; email: string | null; message: string | null;
  status: 'pending' | 'approved' | 'rented' | 'rejected'; created_at: string;
  unit_id: string | null; room_id: string | null;
};

export default function Requests() {
  const { lang } = usePrefs();
  const ar = lang === 'ar';
  const [rows, setRows] = useState<Req[]>([]);
  const [tab, setTab] = useState<'pending' | 'approved' | 'rented' | 'rejected' | 'all'>('pending');
  const [rent, setRent] = useState<Req | null>(null);
  const [form, setForm] = useState({ start: todayISO(), end: addMonths(todayISO(), 12), rent: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const { data } = await supabase.from('requests').select('*').order('created_at', { ascending: false });
    setRows((data || []) as Req[]);
  }
  useEffect(() => { load(); }, []);

  const list = useMemo(() => (tab === 'all' ? rows : rows.filter((r) => r.status === tab)), [rows, tab]);

  async function setStatus(r: Req, status: Req['status']) {
    await supabase.from('requests').update({ status, decided_at: new Date().toISOString() }).eq('id', r.id);
    load();
  }

  async function confirmRent() {
    if (!rent) return;
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc('rent_request', {
      p_request: rent.id, p_start: form.start, p_end: form.end, p_rent: Number(form.rent || 0),
    });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setRent(null);
    load();
  }

  const chip = (active: boolean) => `px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors ${
    active ? 'bg-primary-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-accent-400'}`;

  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-primary-900">{ar ? 'طلبات الإيجار' : 'Rental requests'}</h1>
          <p className="text-xs text-gray-500 mt-1">{ar ? 'الطلب بييجي من صفحة الوحدات، والإدارة هي اللي بتحرّكه.' : 'Requests arrive from the public page; the manager moves them.'}</p>
        </div>
        <span className="px-2 py-1 rounded-lg bg-accent-50 border border-accent-200 text-[10.5px] font-semibold text-accent-800">{ar ? 'بيانات تجريبية' : 'Demo data'}</span>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {(['pending', 'approved', 'rented', 'rejected', 'all'] as const).map((s) => (
          <button key={s} className={chip(tab === s)} onClick={() => setTab(s)}>
            {s === 'pending' ? (ar ? 'جديدة' : 'New') : s === 'approved' ? (ar ? 'موافق عليها' : 'Approved') : s === 'rented' ? (ar ? 'مؤجرة' : 'Rented') : s === 'rejected' ? (ar ? 'مرفوضة' : 'Rejected') : (ar ? 'الكل' : 'All')}
            {s !== 'all' && <span className="opacity-60"> ({count(s)})</span>}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-gray-500 text-[11px] border-b border-gray-200 bg-surface-100">
              <th className="text-start px-3 py-2 font-medium">{ar ? 'الاسم' : 'Name'}</th>
              <th className="text-start px-3 py-2 font-medium">{ar ? 'الموبايل' : 'Phone'}</th>
              <th className="text-start px-3 py-2 font-medium">{ar ? 'الوحدة' : 'Unit'}</th>
              <th className="text-start px-3 py-2 font-medium">{ar ? 'التاريخ' : 'Date'}</th>
              <th className="text-start px-3 py-2 font-medium">{ar ? 'الحالة' : 'Status'}</th>
              <th className="text-end px-3 py-2 font-medium">{ar ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-2.5 font-semibold text-primary-900">{r.name}</td>
                <td className="px-3 py-2.5 tabular-nums" dir="ltr">{r.phone}</td>
                <td className="px-3 py-2.5 text-gray-600">{r.room_id ? (ar ? 'غرفة' : 'Room') : (ar ? 'شقة' : 'Apartment')} · {String(r.room_id || r.unit_id).slice(0, 8)}</td>
                <td className="px-3 py-2.5 text-gray-500">{fmtDateShort(r.created_at)}</td>
                <td className="px-3 py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                    r.status === 'pending' ? 'bg-warning-50 text-warning-700' : r.status === 'approved' ? 'bg-primary-50 text-primary-700' : r.status === 'rented' ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700'}`}>
                    {r.status === 'pending' ? (ar ? 'جديد' : 'New') : r.status === 'approved' ? (ar ? 'موافق عليه' : 'Approved') : r.status === 'rented' ? (ar ? 'مؤجر' : 'Rented') : (ar ? 'مرفوض' : 'Rejected')}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <a href={waLink(r.phone, ar ? `مرحباً ${r.name}، بخصوص طلب الإيجار بتاعك.` : `Hello ${r.name}, about your rental request.`)} target="_blank" rel="noreferrer"
                      className="w-7 h-7 grid place-items-center rounded-lg bg-[#25D366] text-[#06301A]"><MessageCircle className="w-3.5 h-3.5" /></a>
                    {r.status === 'pending' && (
                      <>
                        <button onClick={() => setStatus(r, 'approved')} title={ar ? 'موافقة' : 'Approve'} className="w-7 h-7 grid place-items-center rounded-lg bg-primary-50 text-primary-700"><Check className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setStatus(r, 'rejected')} title={ar ? 'رفض' : 'Reject'} className="w-7 h-7 grid place-items-center rounded-lg bg-error-50 text-error-700"><X className="w-3.5 h-3.5" /></button>
                      </>
                    )}
                    {(r.status === 'pending' || r.status === 'approved') && (
                      <button onClick={() => { setRent(r); setForm({ start: todayISO(), end: addMonths(todayISO(), 12), rent: '' }); }}
                        className="px-2.5 h-7 rounded-lg bg-primary-900 text-white text-[11px] font-semibold inline-flex items-center gap-1">
                        <KeyRound className="w-3.5 h-3.5" /> {ar ? 'تأجير' : 'Rent'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && (
          <div className="py-14 text-center text-gray-500">
            <Inbox className="w-6 h-6 mx-auto mb-2 opacity-60" />
            <p className="text-[12.5px]">{ar ? 'مفيش طلبات هنا.' : 'No requests here.'}</p>
          </div>
        )}
      </div>

      {rent && (
        <div className="fixed inset-0 z-50 bg-primary-950/50 grid place-items-center p-4" onClick={() => setRent(null)}>
          <div className="w-full max-w-md bg-white rounded-2xl p-4" onClick={(e) => e.stopPropagation()}>
            <p className="text-[14px] font-extrabold text-primary-900 mb-1">{ar ? 'تأجير الوحدة' : 'Rent this unit'}</p>
            <p className="text-[11.5px] text-gray-500 mb-3">{rent.name} · {rent.phone}</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-gray-500">{ar ? 'بداية العقد' : 'Start'}
                <input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
              </label>
              <label className="text-[11px] text-gray-500">{ar ? 'نهاية العقد' : 'End'}
                <input type="date" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
              </label>
              <label className="text-[11px] text-gray-500 col-span-2">{ar ? 'الإيجار الشهري (درهم)' : 'Monthly rent (dirhams)'}
                <input type="number" value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-xl border border-gray-300 text-[12.5px]" />
              </label>
            </div>
            {err && <p className="text-[11.5px] text-error-600 mt-2">{err}</p>}
            <p className="text-[10.5px] text-gray-500 mt-2">{ar ? 'هيتعمل سجل مستأجر، والوحدة تتحول لمؤجرة وتختفي من الصفحة العامة.' : 'This creates the tenant record, marks the unit occupied and removes it from the public page.'}</p>
            <div className="flex gap-2 mt-3">
              <button onClick={confirmRent} disabled={busy} className="flex-1 py-2.5 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold disabled:opacity-60">{busy ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'تأكيد التأجير' : 'Confirm')}</button>
              <button onClick={() => setRent(null)} className="px-4 py-2.5 rounded-xl border border-gray-300 text-[12.5px] font-semibold">{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
