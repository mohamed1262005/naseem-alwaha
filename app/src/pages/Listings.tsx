import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Pencil } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast } from '../components/ui';
import { money } from '../lib/format';

export default function Listings() {
  const [units, setUnits] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [tab, setTab] = useState<'units' | 'rooms'>('units');
  const [edit, setEdit] = useState<any>(null);
  const [form, setForm] = useState({ listing_title: '', listing_notes: '', monthly_rent: '' });

  async function load() {
    const { data: u } = await supabase.from('units').select('*, buildings(name, area, city)').order('code');
    setUnits(u || []);
    const { data: r } = await supabase.from('rooms').select('*, units(code, buildings(name, area, city))').order('code');
    setRooms(r || []);
  }
  useEffect(() => { load(); }, []);

  async function toggle(table: 'units' | 'rooms', row: any) {
    const { error } = await supabase.from(table).update({ listing_visible: !row.listing_visible }).eq('id', row.id);
    if (error) { toast('مش قادر أعدّل', true); return; }
    load();
  }

  function openEdit(table: 'units' | 'rooms', row: any) {
    setEdit({ table, row });
    setForm({ listing_title: row.listing_title || '', listing_notes: row.listing_notes || '', monthly_rent: String(row.monthly_rent || '') });
  }

  async function save() {
    if (!edit) return;
    const { error } = await supabase.from(edit.table).update({
      listing_title: form.listing_title || null, listing_notes: form.listing_notes || null,
      monthly_rent: form.monthly_rent ? Number(form.monthly_rent) : edit.row.monthly_rent,
    }).eq('id', edit.row.id);
    if (error) { toast('مش قادر أحفظ', true); return; }
    toast('تم الحفظ'); setEdit(null); load();
  }

  const rows = tab === 'units' ? units : rooms;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">العرض العام</div>
          <div className="sub">الشقق والغرف اللي تظهر للعملاء بأسعارها بالدرهم</div>
        </div>
        <a className="btn btn-primary" href="#/site" target="_blank" rel="noreferrer"><ExternalLink size={16} /> فتح صفحة العرض</a>
      </div>

      <div className="segmented" style={{ marginBottom: 16 }}>
        <button className={tab === 'units' ? 'on' : ''} onClick={() => setTab('units')}>الشقق ({units.filter((u) => u.listing_visible).length} ظاهرة)</button>
        <button className={tab === 'rooms' ? 'on' : ''} onClick={() => setTab('rooms')}>الغرف ({rooms.filter((r) => r.listing_visible).length} ظاهرة)</button>
      </div>

      <Card>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr><th>الوحدة</th><th>المبنى</th><th>العنوان التجاري</th><th>السعر</th><th>الحالة</th><th>في العرض</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const b = tab === 'units' ? r.buildings : r.units?.buildings;
                return (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>{tab === 'units' ? 'شقة ' + r.code : r.code}</td>
                    <td className="muted">{b?.name} · {b?.area}</td>
                    <td>{r.listing_title || <span className="muted">—</span>}</td>
                    <td className="num">{money(r.monthly_rent)}</td>
                    <td className="muted">{r.status === 'vacant' ? 'متاحة' : r.status === 'occupied' ? 'مأهولة' : 'صيانة'}</td>
                    <td>
                      <button className="icon-btn" onClick={() => toggle(tab, r)} title={r.listing_visible ? 'ظاهرة' : 'مخفية'}>
                        {r.listing_visible ? <Eye size={15} style={{ color: 'var(--ok)' }} /> : <EyeOff size={15} />}
                      </button>
                    </td>
                    <td><button className="btn btn-sm" onClick={() => openEdit(tab, r)}><Pencil size={13} /> تعديل</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="تعديل بيانات العرض"
        footer={<><button className="btn btn-primary" onClick={save}>حفظ</button><button className="btn" onClick={() => setEdit(null)}>إلغاء</button></>}>
        <Field label="العنوان التجاري"><input className="input" value={form.listing_title} onChange={(e) => setForm({ ...form, listing_title: e.target.value })} placeholder="شقة غرفتين في ديرة - قريبة من المترو" /></Field>
        <Field label="الوصف"><textarea className="input" value={form.listing_notes} onChange={(e) => setForm({ ...form, listing_notes: e.target.value })} /></Field>
        <Field label="السعر الشهري (درهم)"><input className="input" type="number" value={form.monthly_rent} onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })} /></Field>
      </Modal>
    </div>
  );
}
