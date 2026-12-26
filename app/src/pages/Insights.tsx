import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, RefreshCw, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie, LineChart, Line } from 'recharts';
import { supabase } from '../lib/supabase';
import { Card, Badge, Empty, Spinner, toast } from '../components/ui';
import { money, fmtMonthShort, pct, daysLate, monthStart, fmtDate } from '../lib/format';

export default function Insights() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [ai, setAi] = useState<{ status: string; content: string | null; error: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [reportAt, setReportAt] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: inv }, { data: ex }, { data: rm }] = await Promise.all([
        supabase.from('invoices').select('*, tenants(full_name, rooms(code, units(code, buildings(name))))'),
        supabase.from('expenses').select('amount, spent_on, category'),
        supabase.from('rooms').select('id,status'),
      ]);
      setInvoices(inv || []); setExpenses(ex || []); setRooms(rm || []);
    })();
  }, []);

  const months = useMemo(() => {
    const arr: { key: string; label: string; due: number; collected: number; rate: number; exp: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      const inv = invoices.filter((x) => x.period_month?.slice(0, 7) === key);
      const due = inv.reduce((s, x) => s + Number(x.amount), 0);
      const collected = inv.reduce((s, x) => s + Number(x.paid_amount), 0);
      const exp = expenses.filter((e) => e.spent_on?.slice(0, 7) === key).reduce((s, e) => s + Number(e.amount), 0);
      arr.push({ key, label: fmtMonthShort(key + '-01'), due, collected, rate: due ? (collected / due) * 100 : 0, exp });
    }
    return arr;
  }, [invoices, expenses]);

  const aging = useMemo(() => {
    const buckets = [
      { name: '١-٣٠ يوم', min: 1, max: 30, value: 0, color: '#C79B3B' },
      { name: '٣١-٦٠ يوم', min: 31, max: 60, value: 0, color: '#B07A16' },
      { name: 'أكثر من ٦٠', min: 61, max: 99999, value: 0, color: '#B23A2A' },
    ];
    invoices.filter((i) => ['late', 'unpaid', 'partial'].includes(i.status)).forEach((i) => {
      const d = daysLate(i.due_date);
      if (d <= 0) return;
      const b = buckets.find((x) => d >= x.min && d <= x.max);
      if (b) b.value += Number(i.amount) - Number(i.paid_amount);
    });
    return buckets;
  }, [invoices]);

  const expCats = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => { map[e.category] = (map[e.category] || 0) + Number(e.amount); });
    const names: Record<string, string> = { maintenance: 'صيانة', utilities: 'فواتير', cleaning: 'نظافة', management: 'إدارة', other: 'أخرى' };
    const colors = ['#0F2B46', '#C79B3B', '#17795B', '#2C5F8A', '#B23A2A'];
    return Object.entries(map).map(([k, v], i) => ({ name: names[k] || k, value: v, color: colors[i % colors.length] }));
  }, [expenses]);

  const kpis = useMemo(() => {
    const cur = months[months.length - 1];
    const prev = months[months.length - 2];
    const lateTotal = invoices.filter((i) => i.status === 'late').reduce((s, i) => s + Number(i.amount) - Number(i.paid_amount), 0);
    const totalDue = invoices.reduce((s, i) => s + Number(i.amount), 0);
    const totalPaid = invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
    const totalExp = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const occ = rooms.length ? (rooms.filter((r) => r.status === 'occupied').length / rooms.length) * 100 : 0;
    return {
      rate: totalDue ? (totalPaid / totalDue) * 100 : 0,
      margin: totalPaid ? ((totalPaid - totalExp) / totalPaid) * 100 : 0,
      lateTotal, occ,
      deltaRate: cur && prev ? cur.rate - prev.rate : 0,
    };
  }, [invoices, expenses, months, rooms]);

  async function runAI() {
    setBusy(true);
    setAi({ status: 'pending', content: null, error: null });
    try {
      const { data, error } = await supabase.rpc('ai_analyze');
      if (error) throw error;
      const id = data as string;
      for (let i = 0; i < 15; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const { data: rep, error: e2 } = await supabase.rpc('ai_report', { p_id: id });
        if (e2) throw e2;
        const row = (rep as any[])?.[0];
        if (row) setAi(row);
        if (row && (row.status === 'done' || row.status === 'error')) { if (row.status === 'done') setReportAt(new Date().toISOString()); break; }
      }
    } catch (e: any) {
      const msg = String(e?.message || e);
      toast(msg.includes('not configured') ? 'مفتاح الذكاء الاصطناعي مش متضاف لسه' : 'التحليل مش راضي يشتغل دلوقتي', true);
      setAi({ status: 'error', content: null, error: msg });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">التحليل الذكي</div>
          <div className="sub">أرقام حقيقية من دفعاتك ومصاريفك، مع تحليل مكتوب بالذكاء الاصطناعي</div>
        </div>
      </div>

      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <div className="kpi"><div className="kpi-label">نسبة التحصيل الكلية</div><div className="kpi-value">{pct(kpis.rate)}</div><div className="kpi-foot">{kpis.deltaRate >= 0 ? <TrendingUp size={13} color="var(--ok)" /> : <TrendingDown size={13} color="var(--danger)" />} مقارنة بالشهر السابق {pct(Math.abs(kpis.deltaRate))}</div></div>
        <div className="kpi"><div className="kpi-label">هامش الربح</div><div className="kpi-value" style={{ color: kpis.margin > 0 ? 'var(--ok)' : 'var(--danger)' }}>{pct(kpis.margin)}</div><div className="kpi-foot">بعد كل المصاريف</div></div>
        <div className="kpi"><div className="kpi-label">إجمالي المتأخرات</div><div className="kpi-value" style={{ color: 'var(--danger)' }}>{money(kpis.lateTotal)}</div><div className="kpi-foot">{invoices.filter((i) => i.status === 'late').length} فاتورة متأخرة</div></div>
        <div className="kpi"><div className="kpi-label">الإشغال</div><div className="kpi-value">{pct(kpis.occ)}</div><div className="kpi-foot">{rooms.filter((r) => r.status === 'occupied').length} غرفة من {rooms.length}</div></div>
      </div>

      <div className="ai-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="ai-title"><Sparkles size={18} color="#E7C877" /> تحليل الذكاء الاصطناعي</div>
          <button className="btn btn-gold btn-sm" onClick={runAI} disabled={busy}>
            {busy ? <><Spinner /> جاري التحليل…</> : <><RefreshCw size={14} /> {ai?.content ? 'تحليل من جديد' : 'حلّل الأرقام'}</>}
          </button>
        </div>
        {!ai && !busy && (
          <div className="ai-body" style={{ marginTop: 12 }}>
            اضغط «حلّل الأرقام». المحرك هيقرأ التحصيل والمتأخرات والمصاريف والإشغال من قاعدة البيانات، ويكتب لك تحليل بالعربي:
            مين بيماطل، أي مبنى بيخسر، وإيه أول ٣ خطوات تعملها الشهر ده.
          </div>
        )}
        {busy && !ai?.content && <div className="ai-body" style={{ marginTop: 12 }}>بقرأ الأرقام وبكتب التحليل…</div>}
        {ai?.content && <div className="ai-body">{ai.content}</div>}
        {ai?.status === 'error' && <div className="ai-body" style={{ color: '#F3C6BC' }}>التحليل مش متاح دلوقتي. الأرقام والمؤشرات تحت شغالة عادي.</div>}
        {reportAt && <div className="ai-meta">آخر تحليل: {fmtDate(reportAt)}</div>}
      </div>

      <div className="grid g-2" style={{ marginBottom: 16 }}>
        <Card>
          <div className="card-head"><div className="card-title">نسبة التحصيل شهرياً</div></div>
          <div className="card-body chart-box" style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={months}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEAE1" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71818F' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#71818F' }} axisLine={false} tickLine={false} width={38} />
                <Tooltip formatter={(v: any) => [Math.round(Number(v)) + '٪', 'نسبة التحصيل']} contentStyle={{ fontFamily: 'IBM Plex Sans Arabic', borderRadius: 12, fontSize: 12 }} />
                <Line type="monotone" dataKey="rate" stroke="#C79B3B" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="card-head"><div className="card-title">أعمار المتأخرات</div></div>
          <div className="card-body chart-box" style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aging}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEAE1" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71818F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#71818F' }} axisLine={false} tickLine={false} width={54} tickFormatter={(v) => (v >= 1000 ? v / 1000 + 'k' : String(v))} />
                <Tooltip formatter={(v: any) => [money(Number(v)), 'مستحق']} contentStyle={{ fontFamily: 'IBM Plex Sans Arabic', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={70}>
                  {aging.map((a, i) => <Cell key={i} fill={a.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid g-2">
        <Card>
          <div className="card-head"><div className="card-title">المصاريف حسب النوع</div></div>
          <div className="card-body" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ width: 170, height: 170 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={expCats} dataKey="value" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={2}>
                    {expCats.map((c, i) => <Cell key={i} fill={c.color} />)}
                  </Pie>
                  <Tooltip formatter={(v: any) => money(Number(v))} contentStyle={{ fontFamily: 'IBM Plex Sans Arabic', borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ flex: 1, minWidth: 160 }}>
              {expCats.map((c) => (
                <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                  <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: c.color, marginInlineEnd: 8 }} />{c.name}</span>
                  <b>{money(c.value)}</b>
                </div>
              ))}
              {expCats.length === 0 && <Empty title="مفيش مصاريف مسجلة" />}
            </div>
          </div>
        </Card>

        <Card>
          <div className="card-head"><div className="card-title">أكبر المخاطر</div><AlertTriangle size={16} style={{ color: 'var(--warn)' }} /></div>
          <div className="card-body" style={{ paddingTop: 8 }}>
            {invoices.filter((i) => i.status === 'late')
              .sort((a, b) => (Number(b.amount) - Number(b.paid_amount)) - (Number(a.amount) - Number(a.paid_amount)))
              .slice(0, 5)
              .map((i) => (
                <div className="list-row" key={i.id}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{i.tenants?.full_name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {i.tenants?.rooms?.units?.buildings?.name} · متأخر {daysLate(i.due_date)} يوم
                    </div>
                  </div>
                  <Badge tone="danger">{money(Number(i.amount) - Number(i.paid_amount))}</Badge>
                </div>
              ))}
            {invoices.filter((i) => i.status === 'late').length === 0 && <Empty title="مفيش مخاطر حالياً" />}
          </div>
        </Card>
      </div>
    </div>
  );
}
