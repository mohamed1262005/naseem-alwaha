import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet, AlertTriangle, Building2, TrendingUp, ArrowLeft, Wrench, Sparkles, CalendarClock, MessageCircle,
} from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie } from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Card, Badge, Empty, Progress } from '../components/ui';
import { money, fmtDate, fmtMonthShort, monthStart, daysLate, waLink, pct, num } from '../lib/format';

export default function Dashboard() {
  const { settings } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [cash, setCash] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [inv, ch, ex, un, rm, wo, tn] = await Promise.all([
        supabase.from('invoices').select('id,tenant_id,period_month,due_date,amount,paid_amount,paid_on,status,tenants(full_name,phone,rooms(code,units(code,buildings(name))))'),
        supabase.from('v_monthly_cash').select('*'),
        supabase.from('expenses').select('amount,spent_on,category'),
        supabase.from('units').select('id,status,building_id,buildings(name)'),
        supabase.from('rooms').select('id,status,unit_id'),
        supabase.from('work_orders').select('id,code,title,priority,status,reported_at,buildings(name),units(code),rooms(code)').in('status', ['new', 'assigned', 'in_progress']).order('reported_at', { ascending: false }),
        supabase.from('tenants').select('id,full_name,phone,contract_end,status,rent_amount,rooms(code,units(code,buildings(name)))').eq('status', 'active'),
      ]);
      setInvoices(inv.data || []);
      setCash(ch.data || []);
      setExpenses(ex.data || []);
      setUnits(un.data || []);
      setRooms(rm.data || []);
      setOrders(wo.data || []);
      setTenants(tn.data || []);
    })();
  }, []);

  const m = monthStart();
  const stats = useMemo(() => {
    const paidThisMonth = invoices.filter((i) => i.paid_on && i.paid_on.slice(0, 7) === m.slice(0, 7))
      .reduce((s, i) => s + Number(i.paid_amount || 0), 0);
    const dueThisMonth = invoices.filter((i) => i.period_month?.slice(0, 7) === m.slice(0, 7))
      .reduce((s, i) => s + Number(i.amount || 0), 0);
    const lateInv = invoices.filter((i) => i.status === 'late');
    const lateTotal = lateInv.reduce((s, i) => s + Number(i.amount - i.paid_amount), 0);
    const expThisMonth = expenses.filter((e) => e.spent_on?.slice(0, 7) === m.slice(0, 7))
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const occRooms = rooms.filter((r) => r.status === 'occupied').length;
    const occUnits = units.filter((u) => u.status === 'occupied').length;
    const expiring = tenants.filter((t) => {
      const d = new Date(t.contract_end).getTime() - Date.now();
      return d > 0 && d < 60 * 86400000;
    }).sort((a, b) => a.contract_end.localeCompare(b.contract_end));

    const byTenant: Record<string, any> = {};
    lateInv.forEach((i) => {
      const k = i.tenant_id;
      if (!byTenant[k]) byTenant[k] = { name: i.tenants?.full_name || '—', phone: i.tenants?.phone || '', room: i.tenants?.rooms, total: 0, oldest: i.due_date, count: 0 };
      byTenant[k].total += Number(i.amount - i.paid_amount);
      byTenant[k].count += 1;
      if (i.due_date < byTenant[k].oldest) byTenant[k].oldest = i.due_date;
    });
    const overdue = Object.values(byTenant).sort((a: any, b: any) => b.total - a.total);

    return { paidThisMonth, dueThisMonth, lateTotal, lateCount: overdue.length, expThisMonth, net: paidThisMonth - expThisMonth, occRooms, occUnits, expiring, overdue };
  }, [invoices, expenses, rooms, units, tenants, m]);

  const chart = cash.map((c) => ({
    name: fmtMonthShort(c.month), rent: Number(c.rent_in), exp: Number(c.expenses_out), net: Number(c.net),
  }));

  const occupancyData = [
    { name: 'مأهولة', value: stats.occRooms, color: '#17795B' },
    { name: 'فاضية', value: rooms.filter((r) => r.status === 'vacant').length, color: '#C79B3B' },
    { name: 'صيانة', value: rooms.filter((r) => r.status === 'maintenance').length, color: '#B23A2A' },
  ].filter((d) => d.value > 0);

  const roomPct = rooms.length ? (stats.occRooms / rooms.length) * 100 : 0;
  const unitPct = units.length ? (stats.occUnits / units.length) * 100 : 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">لوحة التحكم</div>
          <div className="sub">{settings?.org_name || 'أملاك'} · {fmtDate(new Date().toISOString())}</div>
        </div>
        <div className="head-actions">
          <Link to="/payments" className="btn"><Wallet size={16} /> تحصيل دفعة</Link>
          <Link to="/maintenance" className="btn btn-primary"><Wrench size={16} /> طلب صيانة</Link>
        </div>
      </div>

      {settings?.demo_mode && (
        <div className="banner" style={{ marginBottom: 18 }}>
          <AlertTriangle size={16} />
          <span>البيانات المعروضة تجريبية للعرض. أي تعديل تعمله هنا محفوظ في قاعدة البيانات، وتقدر تحذفه من الإعدادات.</span>
        </div>
      )}

      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <div className="kpi hero">
          <div className="kpi-label"><Wallet size={15} /> محصل هذا الشهر</div>
          <div className="kpi-value">{money(stats.paidThisMonth)}</div>
          <div className="kpi-foot">من إجمالي {money(stats.dueThisMonth)} مستحقة</div>
        </div>
        <div className="kpi">
          <div className="kpi-label"><AlertTriangle size={15} /> متأخرات</div>
          <div className="kpi-value" style={{ color: stats.lateTotal ? 'var(--danger)' : undefined }}>{money(stats.lateTotal)}</div>
          <div className="kpi-foot">{stats.lateCount} مستأجر متأخر</div>
        </div>
        <div className="kpi">
          <div className="kpi-label"><Building2 size={15} /> إشغال الغرف</div>
          <div className="kpi-value">{pct(roomPct)}</div>
          <div className="kpi-foot">{stats.occRooms} من {rooms.length} غرفة</div>
        </div>
        <div className="kpi">
          <div className="kpi-label"><TrendingUp size={15} /> صافي الشهر</div>
          <div className="kpi-value" style={{ color: stats.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{money(stats.net)}</div>
          <div className="kpi-foot">مصاريف {money(stats.expThisMonth)}</div>
        </div>
      </div>

      <div className="grid g-side" style={{ marginBottom: 16 }}>
        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">الداخل والخارج</div>
              <div className="card-sub">آخر ١٢ شهر بالدرهم</div>
            </div>
            <div className="legend">
              <span><i style={{ background: '#C79B3B' }} />إيجارات محصلة</span>
              <span><i style={{ background: '#0F2B46' }} />مصاريف</span>
            </div>
          </div>
          <div className="card-body chart-box" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEAE1" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71818F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#71818F' }} axisLine={false} tickLine={false} width={54}
                  tickFormatter={(v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : String(v))} />
                <Tooltip
                  formatter={(v: any, n: any) => [money(Number(v)), n === 'rent' ? 'إيجارات' : n === 'exp' ? 'مصاريف' : 'الصافي']}
                  contentStyle={{ fontFamily: 'IBM Plex Sans Arabic', borderRadius: 12, border: '1px solid #E7E2D8', fontSize: 12 }} />
                <Bar dataKey="rent" fill="#C79B3B" radius={[6, 6, 0, 0]} maxBarSize={26} />
                <Bar dataKey="exp" fill="#0F2B46" radius={[6, 6, 0, 0]} maxBarSize={26} />
                <Line type="monotone" dataKey="net" stroke="#17795B" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="card-head">
            <div className="card-title">الإشغال</div>
            <Link to="/buildings" className="btn btn-ghost btn-sm">التفاصيل <ArrowLeft size={14} /></Link>
          </div>
          <div className="card-body">
            <div style={{ height: 150 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={occupancyData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={66} paddingAngle={2}>
                    {occupancyData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip formatter={(v: any, n: any) => [num(Number(v)) + ' غرفة', n]} contentStyle={{ fontFamily: 'IBM Plex Sans Arabic', borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="legend" style={{ justifyContent: 'center', marginBottom: 16 }}>
              {occupancyData.map((d) => <span key={d.name}><i style={{ background: d.color }} />{d.name} ({d.value})</span>)}
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                <span>إشغال الغرف</span><b>{pct(roomPct)}</b>
              </div>
              <Progress value={roomPct} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                <span>إشغال الشقق</span><b>{pct(unitPct)}</b>
              </div>
              <Progress value={unitPct} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid g-2" style={{ marginBottom: 16 }}>
        <Card>
          <div className="card-head">
            <div>
              <div className="card-title">متأخرات تحتاج متابعة</div>
              <div className="card-sub">مرتبة بالإجمالي المستحق</div>
            </div>
            <Link to="/messages" className="btn btn-ghost btn-sm">إرسال تذكير <MessageCircle size={14} /></Link>
          </div>
          <div className="card-body" style={{ paddingTop: 6 }}>
            {stats.overdue.length === 0 && <Empty title="مفيش متأخرات" hint="كل المستأجرين منتظمين في الدفع." />}
            {stats.overdue.slice(0, 5).map((o: any) => (
              <div className="list-row" key={o.name}>
                <div className="avatar" style={{ background: '#FBE8E4', color: '#B23A2A' }}>{(o.name || '').slice(0, 1)}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{o.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {o.room?.units?.buildings?.name} · {o.room?.units?.code} · {o.room?.code} · متأخر {daysLate(o.oldest)} يوم
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div className="num" style={{ color: 'var(--danger)', fontSize: 13.5 }}>{money(o.total)}</div>
                  <a className="btn btn-sm" style={{ marginTop: 4 }} href={waLink(o.phone, `أهلاً ${o.name}، تذكير بخصوص متأخر الإيجار. شكراً.`)} target="_blank" rel="noreferrer">واتساب</a>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid" style={{ gap: 16 }}>
          <Card>
            <div className="card-head">
              <div className="card-title">صيانة مفتوحة</div>
              <Badge tone={orders.length ? 'warn' : 'ok'}>{orders.length} طلب</Badge>
            </div>
            <div className="card-body" style={{ paddingTop: 6 }}>
              {orders.length === 0 && <Empty title="مفيش طلبات صيانة مفتوحة" />}
              {orders.slice(0, 3).map((o) => (
                <div className="list-row" key={o.id}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: o.priority === 'urgent' ? 'var(--danger-soft)' : 'var(--surface-2)', display: 'grid', placeItems: 'center', color: o.priority === 'urgent' ? 'var(--danger)' : 'var(--ink-2)' }}>
                    <Wrench size={16} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{o.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{o.buildings?.name} · {o.units?.code} {o.rooms?.code ? '· ' + o.rooms.code : ''}</div>
                  </div>
                  <Badge tone={o.status === 'new' ? 'info' : o.status === 'in_progress' ? 'warn' : ''}>
                    {o.status === 'new' ? 'جديد' : o.status === 'assigned' ? 'مُسند' : 'قيد التنفيذ'}
                  </Badge>
                </div>
              ))}
              <Link to="/maintenance" className="btn btn-ghost btn-sm" style={{ marginTop: 8 }}>كل طلبات الصيانة <ArrowLeft size={14} /></Link>
            </div>
          </Card>

          <Card>
            <div className="card-head">
              <div className="card-title">عقود تنتهي خلال ٦٠ يوم</div>
              <CalendarClock size={16} style={{ color: 'var(--muted)' }} />
            </div>
            <div className="card-body" style={{ paddingTop: 6 }}>
              {stats.expiring.length === 0 && <Empty title="مفيش عقود قريبة من الانتهاء" />}
              {stats.expiring.slice(0, 3).map((t: any) => (
                <div className="list-row" key={t.id}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.full_name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{t.rooms?.units?.buildings?.name} · {t.rooms?.code}</div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--warn)', fontWeight: 600 }}>{fmtDate(t.contract_end)}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Link to="/insights" style={{ display: 'block' }}>
        <div className="ai-card">
          <div className="ai-title"><Sparkles size={18} color="#E7C877" /> تحليل ذكي للداخل والخارج</div>
          <div className="ai-body" style={{ marginTop: 8 }}>
            اضغط هنا لتحليل أرقامك: مين متأخر وليه، قد إيه بتجمع فعلاً كل شهر، والمصاريف اللي بتاكل الربح، واقتراحات عملية للتحصيل.
          </div>
        </div>
      </Link>
    </div>
  );
}
