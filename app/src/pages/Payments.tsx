import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Receipt, TrendingDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast, Empty, Segmented } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import PaymentModal from '../components/PaymentModal';
import { money, fmtDateShort, fmtMonth, todayISO, monthStart } from '../lib/format';

export default function Payments() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState<'all' | 'late' | 'unpaid' | 'paid'>('all');
  const [pay, setPay] = useState<any>(null);
  const [expOpen, setExpOpen] = useState(false);
  const [expForm, setExpForm] = useState({ building_id: '', category: 'maintenance', amount: '', spent_on: todayISO(), description: '' });

  async function load() {
    const { data } = await supabase.from('invoices')
      .select('*, tenants(id, full_name, phone, rooms(code, units(code, buildings(name))))')
      .order('due_date', { ascending: false });
    setInvoices(data || []);
    const { data: ex } = await supabase.from('expenses').select('*, buildings(name), vendors(name)').order('spent_on', { ascending: false }).limit(60);
    setExpenses(ex || []);
    const { data: b } = await supabase.from('buildings').select('id,name');
    setBuildings(b || []);
  }
  useEffect(() => { load(); }, []);

  const months = useMemo(() => Array.from(new Set(invoices.map((i) => i.period_month?.slice(0, 7)))).filter(Boolean).sort().reverse(), [invoices]);

  const list = useMemo(() => invoices.filter((i) => {
    if (month && i.period_month?.slice(0, 7) !== month) return false;
    if (status === 'all') return true;
    if (status === 'late') return i.status === 'late';
    if (status === 'unpaid') return i.status === 'unpaid' || i.status === 'partial';
    return i.status === 'paid';
  }), [invoices, month, status]);

  const totals = useMemo(() => {
    const due = list.reduce((s, i) => s + Number(i.amount), 0);
    const collected = list.reduce((s, i) => s + Number(i.paid_amount), 0);
    return { due, collected, remaining: due - collected };
  }, [list]);

  const expThisMonth = expenses.filter((e) => e.spent_on?.slice(0, 7) === monthStart().slice(0, 7)).reduce((s, e) => s + Number(e.amount), 0);

  async function addExpense() {
    if (!expForm.amount) { toast('اكتب المبلغ', true); return; }
    const { error } = await supabase.from('expenses').insert({
      building_id: expForm.building_id || null, category: expForm.category,
      amount: Number(expForm.amount), spent_on: expForm.spent_on, description: expForm.description || null,
    });
    if (error) { toast('مش قادر أسجل المصروف', true); return; }
    toast('تم تسجيل المصروف'); setExpOpen(false); setExpForm({ ...expForm, amount: '', description: '' }); load();
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">الدفعات والفواتير</div>
          <div className="sub">مين دفع، مين لسه، ومين متأخر · كل المبالغ بالدرهم</div>
        </div>
        <button className="btn" onClick={() => setExpOpen(true)}><TrendingDown size={16} /> تسجيل مصروف</button>
      </div>

      <div className="grid g-3" style={{ marginBottom: 16 }}>
        <div className="kpi"><div className="kpi-label">إجمالي المستحق</div><div className="kpi-value">{money(totals.due)}</div><div className="kpi-foot">{list.length} فاتورة</div></div>
        <div className="kpi"><div className="kpi-label">محصل</div><div className="kpi-value" style={{ color: 'var(--ok)' }}>{money(totals.collected)}</div><div className="kpi-foot">نسبة التحصيل {totals.due ? Math.round((totals.collected / totals.due) * 100) : 0}٪</div></div>
        <div className="kpi"><div className="kpi-label">متبقي</div><div className="kpi-value" style={{ color: 'var(--danger)' }}>{money(totals.remaining)}</div><div className="kpi-foot">مصاريف الشهر {money(expThisMonth)}</div></div>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <div className="card-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="input" style={{ width: 190 }} value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">كل الشهور</option>
              {months.map((m) => <option key={m} value={m}>{fmtMonth(m + '-01')}</option>)}
            </select>
            <Segmented value={status} onChange={setStatus} options={[
              { value: 'all', label: 'الكل' }, { value: 'late', label: 'متأخر' },
              { value: 'unpaid', label: 'غير مدفوع' }, { value: 'paid', label: 'مدفوع' },
            ]} />
          </div>
          <div className="card-sub">اضغط «تحصيل» لتسجيل دفعة</div>
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>المستأجر</th><th>الوحدة</th><th>الشهر</th><th>الاستحقاق</th><th>المبلغ</th><th>المدفوع</th><th>الحالة</th><th></th></tr></thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td><Link to={`/tenants/${i.tenant_id}`} style={{ fontWeight: 600 }}>{i.tenants?.full_name}</Link></td>
                  <td className="muted">{i.tenants?.rooms?.units?.buildings?.name} · {i.tenants?.rooms?.units?.code} · {i.tenants?.rooms?.code}</td>
                  <td>{fmtMonth(i.period_month)}</td>
                  <td className="muted">{fmtDateShort(i.due_date)}</td>
                  <td className="num">{money(i.amount)}</td>
                  <td className="num" style={{ color: Number(i.paid_amount) ? 'var(--ok)' : 'var(--muted)' }}>{money(i.paid_amount)}</td>
                  <td><StatusBadge status={i.status} /></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <Link to={`/invoice/${i.id}`} className="btn btn-sm" style={{ marginInlineEnd: 6 }}>الفاتورة</Link>
                    {i.status !== 'paid' && <button className="btn btn-sm" onClick={() => setPay(i)}>تحصيل</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length === 0 && <Empty title="مفيش فواتير بالفلتر ده" />}
        </div>
      </Card>

      <Card>
        <div className="card-head">
          <div className="card-title">المصاريف</div>
          <button className="btn btn-sm" onClick={() => setExpOpen(true)}><Plus size={14} /> مصروف</button>
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>التاريخ</th><th>المبنى</th><th>النوع</th><th>الوصف</th><th>المبلغ</th></tr></thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="muted">{fmtDateShort(e.spent_on)}</td>
                  <td>{e.buildings?.name || '—'}</td>
                  <td><span className="tag">{{ maintenance: 'صيانة', utilities: 'فواتير', cleaning: 'نظافة', management: 'إدارة', other: 'أخرى' }[e.category as string] || e.category}</span></td>
                  <td className="muted">{e.description || '—'}</td>
                  <td className="num" style={{ color: 'var(--danger)' }}>{money(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PaymentModal invoice={pay} onClose={() => setPay(null)} onDone={load} />

      <Modal open={expOpen} onClose={() => setExpOpen(false)} title="تسجيل مصروف"
        footer={<><button className="btn btn-primary" onClick={addExpense}>حفظ</button><button className="btn" onClick={() => setExpOpen(false)}>إلغاء</button></>}>
        <div className="form-grid">
          <Field label="المبلغ"><input className="input" type="number" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} /></Field>
          <Field label="التاريخ"><input className="input" type="date" value={expForm.spent_on} onChange={(e) => setExpForm({ ...expForm, spent_on: e.target.value })} /></Field>
          <Field label="المبنى">
            <select className="input" value={expForm.building_id} onChange={(e) => setExpForm({ ...expForm, building_id: e.target.value })}>
              <option value="">عام</option>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="النوع">
            <select className="input" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
              <option value="maintenance">صيانة</option><option value="utilities">فواتير (كهرباء ومياه)</option>
              <option value="cleaning">نظافة</option><option value="management">إدارة</option><option value="other">أخرى</option>
            </select>
          </Field>
        </div>
        <Field label="الوصف"><input className="input" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></Field>
      </Modal>
    </div>
  );
}
