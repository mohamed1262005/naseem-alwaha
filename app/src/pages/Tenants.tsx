import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Phone, MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast, Empty, Segmented } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import { money, fmtDateShort, waLink, daysLate } from '../lib/format';

export default function Tenants() {
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'active' | 'ended' | 'all'>('active');
  const [open, setOpen] = useState(false);
  const [rooms, setRooms] = useState<any[]>([]);
  const [form, setForm] = useState({
    full_name: '', phone: '', room_id: '', rent_amount: '', contract_start: new Date().toISOString().slice(0, 10),
    contract_end: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().slice(0, 10),
    due_day: 1, deposit: '', nationality: '', emirates_id: '', occupants: 1, email: '',
  });

  async function load() {
    const { data } = await supabase.from('v_tenant_account').select('*').order('full_name');
    setRows(data || []);
    const { data: rm } = await supabase.from('rooms').select('id,code,monthly_rent,status,units(code,buildings(name))');
    setRooms(rm || []);
  }
  useEffect(() => { load(); }, []);

  const list = useMemo(() => rows.filter((r) => {
    if (filter !== 'all' && r.tenant_status !== filter) return false;
    if (!q) return true;
    const s = (r.full_name + ' ' + r.phone + ' ' + (r.room_code || '') + ' ' + (r.building_name || '')).toLowerCase();
    return s.includes(q.toLowerCase());
  }), [rows, q, filter]);

  async function save() {
    if (!form.full_name.trim() || !form.phone.trim() || !form.room_id) { toast('الاسم والتليفون والغرفة مطلوبين', true); return; }
    const room = rooms.find((r) => r.id === form.room_id);
    const { error } = await supabase.from('tenants').insert({
      full_name: form.full_name, phone: form.phone, room_id: form.room_id,
      rent_amount: Number(form.rent_amount) || Number(room?.monthly_rent) || 0,
      contract_start: form.contract_start, contract_end: form.contract_end,
      due_day: Number(form.due_day) || 1, deposit: form.deposit ? Number(form.deposit) : 0,
      nationality: form.nationality || null, emirates_id: form.emirates_id || null,
      occupants: Number(form.occupants) || 1, email: form.email || null, status: 'active',
    });
    if (error) { toast('مش قادر أضيف المستأجر', true); return; }
    await supabase.from('rooms').update({ status: 'occupied' }).eq('id', form.room_id);
    toast('تم إضافة المستأجر');
    setOpen(false);
    setForm({ ...form, full_name: '', phone: '', room_id: '', rent_amount: '', deposit: '', emirates_id: '' });
    load();
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">المستأجرون</div>
          <div className="sub">{rows.filter((r) => r.tenant_status === 'active').length} مستأجر نشط · كل واحد بغرفته وتاريخه ومتأخراته</div>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> مستأجر جديد</button>
      </div>

      <Card>
        <div className="card-head" style={{ gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={16} style={{ position: 'absolute', insetInlineStart: 12, top: 12, color: 'var(--muted)' }} />
            <input className="input" style={{ paddingInlineStart: 36 }} placeholder="ابحث بالاسم أو التليفون أو الغرفة" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Segmented value={filter} onChange={setFilter} options={[{ value: 'active', label: 'نشط' }, { value: 'ended', label: 'منتهي' }, { value: 'all', label: 'الكل' }]} />
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>المستأجر</th><th>المبنى والوحدة</th><th>التليفون</th><th>الإيجار</th>
                <th>نهاية العقد</th><th>المستحق</th><th>الحالة</th><th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.tenant_id}>
                  <td>
                    <Link to={`/tenants/${t.tenant_id}`} style={{ fontWeight: 600 }}>{t.full_name}</Link>
                    <div className="muted" style={{ fontSize: 11.5 }}>{t.nationality || ''}</div>
                  </td>
                  <td className="muted">{t.building_name} · {t.unit_code} · {t.room_code}</td>
                  <td dir="ltr" style={{ textAlign: 'right' }}>{t.phone}</td>
                  <td className="num">{money(t.rent_amount)}</td>
                  <td className="muted">{fmtDateShort(t.contract_end)}</td>
                  <td className="num" style={{ color: Number(t.outstanding) > 0 ? 'var(--danger)' : 'var(--ok)' }}>
                    {Number(t.outstanding) > 0 ? money(t.outstanding) : '—'}
                    {Number(t.outstanding) > 0 && <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>متأخر {daysLate(t.oldest_due)} يوم</div>}
                  </td>
                  <td><StatusBadge status={t.tenant_status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <a className="icon-btn" href={waLink(t.phone, 'أهلاً ' + t.full_name + '،')} target="_blank" rel="noreferrer" title="واتساب"><MessageCircle size={15} /></a>
                      <Link className="icon-btn" to={`/tenants/${t.tenant_id}`} title="الملف"><Phone size={15} /></Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length === 0 && <Empty title="مفيش نتائج" hint="جرّب بحث تاني أو فلتر مختلف." />}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="مستأجر جديد" wide
        footer={<><button className="btn btn-primary" onClick={save}>حفظ</button><button className="btn" onClick={() => setOpen(false)}>إلغاء</button></>}>
        <div className="form-grid">
          <Field label="الاسم الكامل"><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label="رقم الواتساب"><input className="input" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+9715xxxxxxxx" /></Field>
          <Field label="الغرفة">
            <select className="input" value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })}>
              <option value="">اختر الغرفة</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.units?.buildings?.name} · {r.units?.code} · {r.code} ({r.status === 'occupied' ? 'مأهولة' : 'فاضية'})</option>
              ))}
            </select>
          </Field>
          <Field label="الإيجار الشهري"><input className="input" type="number" value={form.rent_amount} onChange={(e) => setForm({ ...form, rent_amount: e.target.value })} placeholder="1500" /></Field>
          <Field label="بداية العقد"><input className="input" type="date" value={form.contract_start} onChange={(e) => setForm({ ...form, contract_start: e.target.value })} /></Field>
          <Field label="نهاية العقد"><input className="input" type="date" value={form.contract_end} onChange={(e) => setForm({ ...form, contract_end: e.target.value })} /></Field>
          <Field label="يوم الاستحقاق في الشهر"><input className="input" type="number" min={1} max={28} value={form.due_day} onChange={(e) => setForm({ ...form, due_day: Number(e.target.value) })} /></Field>
          <Field label="التأمين"><input className="input" type="number" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} /></Field>
          <Field label="الجنسية"><input className="input" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} /></Field>
          <Field label="رقم الهوية الإماراتية"><input className="input" dir="ltr" value={form.emirates_id} onChange={(e) => setForm({ ...form, emirates_id: e.target.value })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
