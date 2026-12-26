import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Wrench, Clock, CheckCircle2, User2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast, Empty, Segmented } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import { money, fmtDate, fmtDateShort, waLink } from '../lib/format';

const NEXT: Record<string, string> = { new: 'assigned', assigned: 'in_progress', in_progress: 'done' };
const NEXT_LABEL: Record<string, string> = { new: 'إسناد لشركة الصيانة', assigned: 'بدء التنفيذ', in_progress: 'تم الإنجاز' };

export default function Maintenance() {
  const [orders, setOrders] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [filter, setFilter] = useState<'open' | 'all' | 'done'>('open');
  const [detail, setDetail] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [form, setForm] = useState({ title: '', description: '', building_id: '', unit_id: '', room_id: '', vendor_id: '', priority: 'normal', scheduled_for: '' });

  async function load() {
    const { data } = await supabase.from('work_orders')
      .select('*, buildings(name), units(code), rooms(code), vendors(name, phone), work_order_updates(id,note,status,created_at)')
      .order('reported_at', { ascending: false });
    setOrders(data || []);
    const { data: v } = await supabase.from('vendors').select('*').eq('active', true);
    setVendors(v || []);
    const { data: b } = await supabase.from('buildings').select('id,name,units(id,code,rooms(id,code))');
    setBuildings(b || []);
  }
  useEffect(() => { load(); }, []);

  const list = useMemo(() => orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'done') return o.status === 'done';
    return ['new', 'assigned', 'in_progress'].includes(o.status);
  }), [orders, filter]);

  async function create() {
    if (!form.title.trim()) { toast('اكتب وصف المشكلة', true); return; }
    const { error } = await supabase.from('work_orders').insert({
      code: 'WO-' + Math.floor(Math.random() * 9000 + 1000),
      title: form.title, description: form.description || null,
      building_id: form.building_id || null, unit_id: form.unit_id || null, room_id: form.room_id || null,
      vendor_id: form.vendor_id || null, priority: form.priority,
      status: form.vendor_id ? 'assigned' : 'new', scheduled_for: form.scheduled_for || null,
    });
    if (error) { toast('مش قادر أضيف الطلب', true); return; }
    toast('تم إنشاء طلب الصيانة'); setOpen(false); setForm({ ...form, title: '', description: '', room_id: '', vendor_id: '' }); load();
  }

  async function advance(o: any) {
    const next = NEXT[o.status];
    if (!next) return;
    const patch: any = { status: next };
    if (next === 'done') patch.completed_at = new Date().toISOString();
    const { error } = await supabase.from('work_orders').update(patch).eq('id', o.id);
    if (error) { toast('مش قادر أحدّث الحالة', true); return; }
    await supabase.from('work_order_updates').insert({ work_order_id: o.id, note: NEXT_LABEL[o.status], status: next });
    toast('تم تحديث الطلب'); setDetail(null); load();
  }

  async function assign(o: any, vendorId: string) {
    await supabase.from('work_orders').update({ vendor_id: vendorId, status: o.status === 'new' ? 'assigned' : o.status }).eq('id', o.id);
    await supabase.from('work_order_updates').insert({ work_order_id: o.id, note: 'تم إسناد الطلب لشركة الصيانة', status: 'assigned' });
    toast('تم الإسناد'); setDetail(null); load();
  }

  async function addNote(o: any) {
    if (!note.trim()) return;
    await supabase.from('work_order_updates').insert({ work_order_id: o.id, note });
    setNote(''); toast('تم إضافة الملاحظة');
    const { data } = await supabase.from('work_orders').select('*, buildings(name), units(code), rooms(code), vendors(name, phone), work_order_updates(id,note,status,created_at)').eq('id', o.id).maybeSingle();
    if (data) setDetail(data);
    load();
  }

  const units = buildings.find((b) => b.id === form.building_id)?.units || [];
  const rooms = units.find((u: any) => u.id === form.unit_id)?.rooms || [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">الصيانة</div>
          <div className="sub">طلبات الصيانة مربوطة بالمبنى والشقة والغرفة، وموجّهة لشركة الصيانة</div>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> طلب صيانة</button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'open', label: 'المفتوحة' }, { value: 'done', label: 'المنتهية' }, { value: 'all', label: 'الكل' }]} />
      </div>

      {list.length === 0 && <Card><Empty title="مفيش طلبات صيانة" hint="أضف طلب جديد من فوق." icon={<Wrench size={22} />} /></Card>}

      <div className="grid g-2">
        {list.map((o) => (
          <Card key={o.id}>
            <div className="card-body" style={{ cursor: 'pointer' }} onClick={() => setDetail(o)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: o.priority === 'urgent' ? 'var(--danger-soft)' : 'var(--surface-2)', color: o.priority === 'urgent' ? 'var(--danger)' : 'var(--navy)', display: 'grid', placeItems: 'center' }}>
                    <Wrench size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{o.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                      {o.buildings?.name} · {o.units?.code || ''} {o.rooms?.code ? '· ' + o.rooms.code : ''} · {o.code}
                    </div>
                  </div>
                </div>
                <StatusBadge status={o.status} />
              </div>
              {o.description && <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 10, lineHeight: 1.7 }}>{o.description}</div>}
              <div style={{ display: 'flex', gap: 14, marginTop: 12, fontSize: 11.5, color: 'var(--muted)', flexWrap: 'wrap' }}>
                <span><Clock size={12} /> {fmtDateShort(o.reported_at)}</span>
                {o.vendors?.name && <span><User2 size={12} /> {o.vendors.name}</span>}
                {o.priority === 'urgent' && <span style={{ color: 'var(--danger)', fontWeight: 600 }}>عاجل</span>}
                {o.cost > 0 && <span>{money(o.cost)}</span>}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title || ''} wide
        footer={detail && NEXT[detail.status] ? <button className="btn btn-primary" onClick={() => advance(detail)}>{NEXT_LABEL[detail.status]}</button> : undefined}>
        {detail && (
          <>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
              <StatusBadge status={detail.status} />
              <span className="tag">{detail.buildings?.name} · {detail.units?.code} {detail.rooms?.code ? '· ' + detail.rooms.code : ''}</span>
              <span className="tag">أُنشئ {fmtDate(detail.reported_at)}</span>
              {detail.vendors?.name && <span className="tag">شركة: {detail.vendors.name}</span>}
            </div>
            {detail.description && <p style={{ fontSize: 13.5, lineHeight: 1.9, color: 'var(--ink-2)', marginBottom: 16 }}>{detail.description}</p>}

            {!detail.vendor_id && (
              <div style={{ marginBottom: 16 }}>
                <div className="label" style={{ marginBottom: 6 }}>إسناد لشركة صيانة</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {vendors.map((v) => <button key={v.id} className="btn btn-sm" onClick={() => assign(detail, v.id)}>{v.name}</button>)}
                </div>
              </div>
            )}
            {detail.vendors?.phone && (
              <a className="btn btn-sm" href={waLink(detail.vendors.phone, `طلب صيانة: ${detail.title} - ${detail.buildings?.name} ${detail.units?.code || ''} ${detail.rooms?.code || ''}`)} target="_blank" rel="noreferrer" style={{ marginBottom: 16 }}>
                إرسال الطلب للشركة على واتساب
              </a>
            )}

            <div className="label" style={{ margin: '18px 0 8px' }}>سجل المتابعة</div>
            {(detail.work_order_updates || []).length === 0 && <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>مفيش تحديثات لسه.</div>}
            {(detail.work_order_updates || []).slice().sort((a: any, b: any) => a.created_at.localeCompare(b.created_at)).map((u: any) => (
              <div key={u.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid #F1EDE5' }}>
                <CheckCircle2 size={15} style={{ color: 'var(--ok)', marginTop: 2 }} />
                <div>
                  <div style={{ fontSize: 13 }}>{u.note}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{fmtDate(u.created_at)}</div>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input className="input" placeholder="اكتب ملاحظة متابعة" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn" onClick={() => addNote(detail)}>إضافة</button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title="طلب صيانة جديد"
        footer={<><button className="btn btn-primary" onClick={create}>حفظ</button><button className="btn" onClick={() => setOpen(false)}>إلغاء</button></>}>
        <Field label="المشكلة"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="تكييف الغرفة لا يبرد" /></Field>
        <Field label="التفاصيل"><textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="form-grid">
          <Field label="المبنى">
            <select className="input" value={form.building_id} onChange={(e) => setForm({ ...form, building_id: e.target.value, unit_id: '', room_id: '' })}>
              <option value="">اختر</option>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="الشقة">
            <select className="input" value={form.unit_id} onChange={(e) => setForm({ ...form, unit_id: e.target.value, room_id: '' })} disabled={!units.length}>
              <option value="">اختر</option>
              {units.map((u: any) => <option key={u.id} value={u.id}>{u.code}</option>)}
            </select>
          </Field>
          <Field label="الغرفة (اختياري)">
            <select className="input" value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })} disabled={!rooms.length}>
              <option value="">كل الشقة</option>
              {rooms.map((r: any) => <option key={r.id} value={r.id}>{r.code}</option>)}
            </select>
          </Field>
          <Field label="شركة الصيانة">
            <select className="input" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })}>
              <option value="">بدون إسناد</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
          <Field label="الأولوية">
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">منخفضة</option><option value="normal">عادية</option><option value="urgent">عاجل</option>
            </select>
          </Field>
          <Field label="موعد الزيارة"><input className="input" type="date" value={form.scheduled_for} onChange={(e) => setForm({ ...form, scheduled_for: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
