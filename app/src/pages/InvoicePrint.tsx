import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, MessageCircle, ArrowRight, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { usePrefs } from '@/lib/prefs';
import { money, fmtDate, waLink } from '@/lib/format';

export default function InvoicePrint() {
  const { id } = useParams();
  const { lang } = usePrefs();
  const ar = lang === 'ar';
  const [inv, setInv] = useState<any>(null);
  const [st, setSt] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('invoices')
        .select('*, tenants(id, full_name, phone, rent_amount, contract_start, contract_end, rooms(code, units(code, buildings(name, area))))')
        .eq('id', id).single();
      setInv(data);
      const { data: s } = await supabase.from('settings').select('*').limit(1).maybeSingle();
      setSt(s);
    })();
  }, [id]);

  if (!inv) return <div className="p-10 text-sm text-gray-500">{ar ? 'جاري التحميل…' : 'Loading…'}</div>;

  const t = inv.tenants || {};
  const room = t.rooms || {};
  const unit = room.units || {};
  const bld = unit.buildings || {};
  const amount = Number(inv.amount || 0);
  const paid = Number(inv.paid_amount || 0);
  const due = Math.max(0, amount - paid);
  const period = new Date(inv.period_month);
  const ym = `${period.getFullYear()}${String(period.getMonth() + 1).padStart(2, '0')}`;
  const invNo = `NW-${ym}-${String(t.id || '').slice(0, 6).toUpperCase()}`;
  const periodLabel = new Intl.DateTimeFormat(ar ? 'ar-AE-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' }).format(period);

  const waText = ar
    ? `مرحباً ${t.full_name}،\nفاتورة إيجار ${periodLabel} — ${bld.name || ''} ${unit.code || ''} ${room.code || ''}\nرقم الفاتورة: ${invNo}\nالمبلغ: ${money(amount)}\nالمدفوع: ${money(paid)}\nالمتبقي: ${money(due)}\nتاريخ الاستحقاق: ${fmtDate(inv.due_date)}\n\nنسيم الواحة للعقارات`
    : `Hello ${t.full_name},\nRent invoice for ${periodLabel} — ${bld.name || ''} ${unit.code || ''} ${room.code || ''}\nInvoice no: ${invNo}\nAmount: ${money(amount)}\nPaid: ${money(paid)}\nOutstanding: ${money(due)}\nDue date: ${fmtDate(inv.due_date)}\n\nNaseem Al Waha Real-Estate`;

  async function logSend() {
    setSending(true);
    const link = waLink(t.phone || '', waText);
    const { error } = await supabase.from('messages').insert({
      tenant_id: t.id, invoice_id: inv.id, kind: 'custom',
      body: waText, status: 'sent', sent_at: new Date().toISOString(), wa_link: link,
    });
    setSending(false);
    if (!error) setSent(new Date().toISOString());
    window.open(link, '_blank');
  }

  return (
    <div className="min-h-screen bg-surface-100 print:bg-white">
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .no-print { display: none !important; }
          .sheet { box-shadow: none !important; border: none !important; margin: 0 !important; border-radius: 0 !important; }
          body { background: #fff !important; }
        }
      `}</style>

      <div className="no-print sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center gap-2">
          <Link to="/payments" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gray-600 px-2.5 py-1.5 rounded-lg hover:bg-gray-100">
            <ArrowRight className="w-4 h-4" /> {ar ? 'رجوع' : 'Back'}
          </Link>
          <div className="flex-1" />
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-900 text-white text-[12.5px] font-semibold">
            <Printer className="w-4 h-4" /> {ar ? 'طباعة' : 'Print'}
          </button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-300 text-[12.5px] font-semibold text-gray-700">
            <Download className="w-4 h-4" /> PDF
          </button>
          <button onClick={logSend} disabled={sending} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#25D366] text-[#06301A] text-[12.5px] font-semibold disabled:opacity-60">
            <MessageCircle className="w-4 h-4" /> {ar ? 'واتساب' : 'WhatsApp'}
          </button>
        </div>
        {sent && <p className="max-w-3xl mx-auto px-4 pb-2 text-[11.5px] text-success-700">{ar ? 'تم تسجيل إرسال الفاتورة في سجل الرسائل.' : 'Invoice send logged in messages.'}</p>}
      </div>

      <div className="sheet bg-white max-w-3xl mx-auto my-4 md:my-6 border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 md:px-9 pt-7 pb-5 border-b border-gray-200 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {st?.logo_url ? <img src={st.logo_url} alt="" className="w-12 h-12 object-contain" /> : <div className="w-12 h-12 rounded-lg bg-primary-900" />}
            <div>
              <p className="text-[15px] font-extrabold text-primary-900 leading-tight">{st?.org_name || 'نسيم الواحة للعقارات'}</p>
              <p className="text-[10px] tracking-wide text-gray-500 mt-0.5">{st?.org_name_en || 'NASEEM AL WAHA REAL-ESTATE L.L.C.'}</p>
              <p className="text-[10.5px] text-gray-500 mt-0.5">{ar ? 'العين — الصناعية' : "Al Ain — Sana'iya"}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[11px] text-gray-500">{ar ? 'فاتورة إيجار' : 'Rent invoice'}</p>
            <p className="text-[13px] font-bold text-primary-900 tabular-nums" dir="ltr">{invNo}</p>
            <p className="text-[11px] text-gray-500 mt-1">{ar ? 'الفترة: ' : 'Period: '}{periodLabel}</p>
          </div>
        </div>

        <div className="px-6 md:px-9 py-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[12.5px]">
          <div>
            <p className="text-[10.5px] text-gray-500 mb-0.5">{ar ? 'المستأجر' : 'Tenant'}</p>
            <p className="font-bold text-primary-900">{t.full_name}</p>
            <p className="text-gray-600 tabular-nums" dir="ltr">{t.phone}</p>
          </div>
          <div>
            <p className="text-[10.5px] text-gray-500 mb-0.5">{ar ? 'الوحدة' : 'Unit'}</p>
            <p className="font-bold text-primary-900">{bld.name} — {unit.code}</p>
            <p className="text-gray-600">{ar ? 'غرفة' : 'Room'} {room.code} · {bld.area}</p>
          </div>
          <div>
            <p className="text-[10.5px] text-gray-500 mb-0.5">{ar ? 'تاريخ الاستحقاق' : 'Due date'}</p>
            <p className="font-semibold text-primary-900">{fmtDate(inv.due_date)}</p>
          </div>
          <div>
            <p className="text-[10.5px] text-gray-500 mb-0.5">{ar ? 'مدة العقد' : 'Contract'}</p>
            <p className="text-gray-700">{fmtDate(t.contract_start)} — {fmtDate(t.contract_end)}</p>
          </div>
        </div>

        <div className="px-6 md:px-9">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-gray-500 text-[11px] border-y border-gray-200">
                <th className="text-start py-2 font-medium">{ar ? 'البيان' : 'Description'}</th>
                <th className="text-end py-2 font-medium">{ar ? 'المبلغ' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="py-3">{ar ? `إيجار شهر ${periodLabel}` : `Rent for ${periodLabel}`}<span className="block text-[11px] text-gray-500">{ar ? `${bld.name} · ${unit.code} · غرفة ${room.code}` : `${bld.name} · ${unit.code} · room ${room.code}`}</span></td>
                <td className="py-3 text-end tabular-nums font-semibold">{money(amount, 2)}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="py-2.5 text-gray-600">{ar ? 'المدفوع' : 'Paid'}{inv.paid_on ? <span className="text-[11px] text-gray-400"> · {fmtDate(inv.paid_on)}</span> : null}</td>
                <td className="py-2.5 text-end tabular-nums text-gray-600">{money(paid, 2)}</td>
              </tr>
              <tr>
                <td className="py-3 font-bold text-primary-900">{ar ? 'المتبقي' : 'Outstanding'}</td>
                <td className="py-3 text-end tabular-nums font-extrabold text-primary-900">{money(due, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="px-6 md:px-9 py-5 mt-2 bg-surface-50 border-t border-gray-200 flex items-center justify-between gap-4">
          <p className="text-[10.5px] text-gray-500 leading-relaxed">
            {ar ? 'هذه الفاتورة صادرة إلكترونياً من نظام نسيم الواحة للعقارات.' : 'Issued electronically by Naseem Al Waha Real-Estate.'}
            <span className="block mt-0.5">{ar ? 'للاستفسار: واتساب ' : 'Enquiries: WhatsApp '}<span dir="ltr">+971 56 309 9935</span></span>
          </p>
          <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold ${inv.status === 'paid' ? 'bg-success-50 text-success-700' : inv.status === 'late' ? 'bg-error-50 text-error-700' : 'bg-warning-50 text-warning-700'}`}>
            {inv.status === 'paid' ? (ar ? 'مدفوعة' : 'Paid') : inv.status === 'late' ? (ar ? 'متأخرة' : 'Late') : inv.status === 'partial' ? (ar ? 'مدفوعة جزئياً' : 'Partially paid') : (ar ? 'غير مدفوعة' : 'Unpaid')}
          </span>
        </div>
      </div>
    </div>
  );
}
