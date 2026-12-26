import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Copy, CheckCheck, Info, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Card, Badge, Empty, toast } from '../components/ui';
import { money, fmtDateShort, fmtMonth, waLink, daysLate, todayISO } from '../lib/format';

type Row = { inv: any; tenant: any; kind: 'due_soon' | 'overdue'; text: string };

export default function Messages() {
  const { settings } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [log, setLog] = useState<any[]>([]);
  const [tab, setTab] = useState<'due' | 'late' | 'sent'>('due');
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  async function load() {
    const { data } = await supabase.from('invoices')
      .select('*, tenants(id, full_name, phone, rooms(code, units(code, buildings(name))))')
      .in('status', ['unpaid', 'partial', 'late'])
      .order('due_date');
    setInvoices(data || []);
    const { data: lg } = await supabase.from('messages').select('*, tenants(full_name)').order('created_at', { ascending: false }).limit(30);
    setLog(lg || []);
  }
  useEffect(() => { load(); }, []);

  const org = settings?.org_name || 'أملاك';
  const days = settings?.reminder_days_before ?? 2;

  function buildText(kind: 'due_soon' | 'overdue', t: any, inv: any) {
    const room = `${t.rooms?.units?.buildings?.name || ''} - شقة ${t.rooms?.units?.code || ''} - ${t.rooms?.code || ''}`;
    const amount = money(Number(inv.amount) - Number(inv.paid_amount));
    if (kind === 'due_soon') {
      return `أهلاً ${t.full_name}،\nتذكير ودّي بإيجار شهر ${fmtMonth(inv.period_month)} للوحدة ${room}.\nالمبلغ: ${amount}\nتاريخ الاستحقاق: ${fmtDateShort(inv.due_date)}\nلو حوّلت بالفعل، ابعتلنا صورة التحويل وشكراً.\n${org}`;
    }
    return `أهلاً ${t.full_name}،\nإيجار شهر ${fmtMonth(inv.period_month)} للوحدة ${room} متأخر.\nالمتبقي: ${amount}\nكان مستحق في: ${fmtDateShort(inv.due_date)} (متأخر ${daysLate(inv.due_date)} يوم)\nنرجو التحويل في أقرب وقت، ولو فيه ظرف كلّمنا ونرتّبها.\n${org}`;
  }

  const rows = useMemo<Row[]>(() => {
    const today = todayISO();
    const limit = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
    const out: Row[] = [];
    invoices.forEach((inv) => {
      const t = inv.tenants;
      if (!t) return;
      if (inv.status === 'late' || inv.due_date < today) {
        out.push({ inv, tenant: t, kind: 'overdue', text: buildText('overdue', t, inv) });
      } else if (inv.due_date <= limit) {
        out.push({ inv, tenant: t, kind: 'due_soon', text: buildText('due_soon', t, inv) });
      }
    });
    return out;
  }, [invoices, days, org]);

  const dueRows = rows.filter((r) => r.kind === 'due_soon');
  const lateRows = rows.filter((r) => r.kind === 'overdue');
  const shown = tab === 'due' ? dueRows : lateRows;

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); toast('تم نسخ الرسالة'); }
    catch { toast('النسخ مش متاح، حدد النص وانسخه يدوي', true); }
  }

  async function markSent(r: Row) {
    const { error } = await supabase.from('messages').insert({
      tenant_id: r.tenant.id, invoice_id: r.inv.id, kind: r.kind, body: r.text, status: 'sent', sent_at: new Date().toISOString(),
      wa_link: waLink(r.tenant.phone, r.text),
    });
    if (error) { toast('مش قادر أسجل الإرسال', true); return; }
    setSentIds((s) => ({ ...s, [r.inv.id]: true }));
    toast('تم التسجيل في سجل الرسائل');
    load();
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">رسائل واتساب</div>
          <div className="sub">تذكير قبل الاستحقاق بـ{days} أيام، ومتابعة المتأخرات</div>
        </div>
      </div>

      <div className="banner" style={{ marginBottom: 16, alignItems: 'flex-start' }}>
        <Info size={16} style={{ marginTop: 2, flex: '0 0 auto' }} />
        <span>
          الرسائل هنا جاهزة للإرسال بضغطة واحدة على واتساب من رقمك. الإرسال التلقائي الكامل (بدون ضغط) يحتاج رقم واتساب بزنس على Meta Cloud API وتوثيق القالب، والكود جاهز للربط وقت ما يتوفر الرقم.
        </span>
      </div>

      <div className="segmented" style={{ marginBottom: 16 }}>
        <button className={tab === 'due' ? 'on' : ''} onClick={() => setTab('due')}>قبل الاستحقاق ({dueRows.length})</button>
        <button className={tab === 'late' ? 'on' : ''} onClick={() => setTab('late')}>متأخرات ({lateRows.length})</button>
        <button className={tab === 'sent' ? 'on' : ''} onClick={() => setTab('sent')}>السجل ({log.length})</button>
      </div>

      {tab !== 'sent' && (
        <Card>
          {shown.length === 0 && <Empty title="مفيش رسائل مطلوبة دلوقتي" hint="كل المستأجرين في السليم." icon={<CheckCheck size={22} />} />}
          {shown.map((r) => (
            <div key={r.inv.id} style={{ padding: '16px 18px', borderBottom: '1px solid #F1EDE5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>{(r.tenant.full_name || '').slice(0, 1)}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{r.tenant.full_name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {r.tenant.rooms?.units?.buildings?.name} · {r.tenant.rooms?.code} · {money(Number(r.inv.amount) - Number(r.inv.paid_amount))}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Badge tone={r.kind === 'overdue' ? 'danger' : 'warn'}>{r.kind === 'overdue' ? `متأخر ${daysLate(r.inv.due_date)} يوم` : 'قبل الاستحقاق'}</Badge>
                  <button className="icon-btn" title="نسخ" onClick={() => copy(r.text)}><Copy size={15} /></button>
                  <a className="btn btn-sm" href={waLink(r.tenant.phone, r.text)} target="_blank" rel="noreferrer"><MessageCircle size={14} /> واتساب</a>
                  <button className="btn btn-sm" onClick={() => markSent(r)} disabled={!!sentIds[r.inv.id]}><Send size={13} /> تم</button>
                </div>
              </div>
              <div style={{ marginTop: 12, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 12, padding: 12, fontSize: 12.5, lineHeight: 1.9, whiteSpace: 'pre-wrap', color: 'var(--ink-2)' }}>
                {r.text}
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'sent' && (
        <Card>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>المستأجر</th><th>النوع</th><th>النص</th><th>التاريخ</th></tr></thead>
              <tbody>
                {log.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.tenants?.full_name}</td>
                    <td><Badge tone={m.kind === 'overdue' ? 'danger' : 'warn'}>{m.kind === 'overdue' ? 'متأخر' : 'قبل الاستحقاق'}</Badge></td>
                    <td className="muted" style={{ maxWidth: 420, fontSize: 12 }}>{m.body.slice(0, 120)}…</td>
                    <td className="muted">{fmtDateShort(m.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {log.length === 0 && <Empty title="مفيش رسائل مسجلة" />}
          </div>
        </Card>
      )}
    </div>
  );
}
