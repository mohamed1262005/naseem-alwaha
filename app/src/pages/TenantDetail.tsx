import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, MessageCircle, Plus, CalendarClock, User, Home, Wallet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast, Empty } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import PaymentModal from '../components/PaymentModal';
import { money, fmtDate, fmtDateShort, fmtMonth, waLink, daysBetween, todayISO, addMonths } from '../lib/format';

export default function TenantDetail() {
  const { id } = useParams();
  const [t, setT] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [pay, setPay] = useState<any>(null);
  const [newInv, setNewInv] = useState(false);
  const [invForm, setInvForm] = useState({ period_month: addMonths(new Date().toISOString().slice(0, 10), 1), amount: '' });

  async function load() {
    const { data } = await supabase.from('tenants')
      .select('*, rooms(code, capacity, monthly_rent, units(code, building_id, buildings(name, area, city)))')
      .eq('id', id).maybeSingle();
    setT(data);
    const { data: inv } = await supabase.from('invoices')
      .select('*, tenants(full_name, phone)')
      .eq('tenant_id', id).order('period_month', { ascending: false });
    setInvoices(inv || []);
    if (data) setInvForm((f) => ({ ...f, amount: String(data.rent_amount) }));
  }
  useEffect(() => { load(); }, [id]);

  async function addInvoice() {
    if (!invForm.period_month) { toast('اختار الشهر', true); return; }
    const due = new Date(invForm.period_month);
    due.setDate(Number(t.due_day) || 1);
    const { error } = await supabase.from('invoices').insert({
      tenant_id: id, period_month: invForm.period_month, due_date: due.toISOString().slice(0, 10),
      amount: Number(invForm.amount) || Number(t.rent_amount), status: 'unpaid',
    });
    if (error) { toast(error.message.includes('duplicate') ? 'فيه فاتورة للشهر ده بالفعل' : 'مش قادر أضيف الفاتورة', true); return; }
    toast('تمت إضافة الفاتورة'); setNewInv(false); load();
  }

  async function endContract() {
    if (!confirm('إنهاء عقد المستأجر؟ الغرفة هتتحول لفاضية.')) return;
    await supabase.from('tenants').update({ status: 'ended' }).eq('id', id);
    await supabase.from('rooms').update({ status: 'vacant' }).eq('id', t.room_id);
    toast('تم إنهاء العقد'); load();
  }

  if (!t) return <div className="page"><div className="skeleton" style={{ height: 160 }} /></div>;

  const outstanding = invoices.filter((i) => ['unpaid', 'partial', 'late'].includes(i.status))
    .reduce((s, i) => s + Number(i.amount - i.paid_amount), 0);
  const paid = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + Number(i.amount), 0);
  const daysLeft = daysBetween(todayISO(), t.contract_end);
  const room = t.rooms;

  return (
    <div className="page">
      <Link to="/tenants" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}><ArrowRight size={15} /> كل المستأجرين</Link>

      <div className="page-head">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="avatar" style={{ width: 56, height: 56, fontSize: 20 }}>{(t.full_name || '').slice(0, 1)}</div>
          <div>
            <div className="h1">{t.full_name}</div>
            <div className="sub">{room?.units?.buildings?.name} · شقة {room?.units?.code} · {room?.code} · <StatusBadge status={t.status} /></div>
          </div>
        </div>
        <div className="head-actions">
          <a className="btn" href={waLink(t.phone, `أهلاً ${t.full_name}،`)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> واتساب</a>
          <button className="btn btn-primary" onClick={() => setNewInv(true)}><Plus size={16} /> فاتورة شهر</button>
        </div>
      </div>

      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <div className="kpi"><div className="kpi-label"><Wallet size={15} /> المستحق</div><div className="kpi-value" style={{ color: outstanding ? 'var(--danger)' : 'var(--ok)' }}>{money(outstanding)}</div><div className="kpi-foot">إجمالي محصل {money(paid)}</div></div>
        <div className="kpi"><div className="kpi-label"><Home size={15} /> الإيجار الشهري</div><div className="kpi-value">{money(t.rent_amount)}</div><div className="kpi-foot">استحقاق يوم {t.due_day} من الشهر</div></div>
        <div className="kpi"><div className="kpi-label"><CalendarClock size={15} /> نهاية العقد</div><div className="kpi-value" style={{ fontSize: 19 }}>{fmtDateShort(t.contract_end)}</div><div className="kpi-foot">{daysLeft > 0 ? `باقي ${daysLeft} يوم` : 'انتهى العقد'}</div></div>
        <div className="kpi"><div className="kpi-label"><User size={15} /> التأمين</div><div className="kpi-value">{money(t.deposit)}</div><div className="kpi-foot">{t.occupants} أفراد · {t.nationality || '—'}</div></div>
      </div>

      <div className="grid g-side">
        <Card>
          <div className="card-head">
            <div className="card-title">الفواتير</div>
            <div className="card-sub">سجل كامل بالشهور</div>
          </div>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>الشهر</th><th>الاستحقاق</th><th>المبلغ</th><th>المدفوع</th><th>الحالة</th><th></th></tr></thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 600 }}>{fmtMonth(i.period_month)}</td>
                    <td className="muted">{fmtDateShort(i.due_date)}</td>
                    <td className="num">{money(i.amount)}</td>
                    <td className="num" style={{ color: Number(i.paid_amount) ? 'var(--ok)' : 'var(--muted)' }}>{money(i.paid_amount)}</td>
                    <td><StatusBadge status={i.status} /></td>
                    <td>{i.status !== 'paid' && <button className="btn btn-sm" onClick={() => setPay(i)}>تحصيل</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {invoices.length === 0 && <Empty title="مفيش فواتير" hint="أضف فاتورة الشهر من فوق." />}
          </div>
        </Card>

        <div className="grid" style={{ gap: 16 }}>
          <Card>
            <div className="card-head"><div className="card-title">بيانات المستأجر</div></div>
            <div className="card-body">
              {[
                ['التليفون', t.phone],
                ['البريد', t.email || '—'],
                ['رقم الهوية', t.emirates_id || '—'],
                ['الجنسية', t.nationality || '—'],
                ['بداية العقد', fmtDate(t.contract_start)],
                ['نهاية العقد', fmtDate(t.contract_end)],
                ['الغرفة', `${room?.units?.buildings?.name} · ${room?.units?.code} · ${room?.code}`],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #F1EDE5', fontSize: 13 }}>
                  <span style={{ color: 'var(--muted)' }}>{k}</span><b style={{ fontWeight: 600 }}>{v}</b>
                </div>
              ))}
              <button className="btn btn-danger btn-block" style={{ marginTop: 16 }} onClick={endContract} disabled={t.status === 'ended'}>
                {t.status === 'ended' ? 'العقد منتهي' : 'إنهاء العقد وإخلاء الغرفة'}
              </button>
            </div>
          </Card>
        </div>
      </div>

      <PaymentModal invoice={pay} onClose={() => setPay(null)} onDone={load} />

      <Modal open={newInv} onClose={() => setNewInv(false)} title="فاتورة شهر جديد"
        footer={<><button className="btn btn-primary" onClick={addInvoice}>حفظ</button><button className="btn" onClick={() => setNewInv(false)}>إلغاء</button></>}>
        <Field label="الشهر"><input className="input" type="date" value={invForm.period_month} onChange={(e) => setInvForm({ ...invForm, period_month: e.target.value })} /></Field>
        <Field label="المبلغ"><input className="input" type="number" value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })} /></Field>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>الاستحقاق هيبقى يوم {t.due_day} من الشهر.</div>
      </Modal>
    </div>
  );
}
