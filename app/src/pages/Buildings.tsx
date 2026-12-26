import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, MapPin, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast, Empty, Progress } from '../components/ui';
import { money, pct } from '../lib/format';

export default function Buildings() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', city: 'دبي', area: '', address: '', notes: '' });
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data } = await supabase.from('buildings').select('*, units(*, rooms(*, tenants(id,full_name,status,rent_amount)))').order('created_at');
    setRows(data || []);
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!form.name.trim()) { toast('اكتب اسم المبنى', true); return; }
    setBusy(true);
    const { error } = await supabase.from('buildings').insert(form);
    setBusy(false);
    if (error) { toast('مش قادر أحفظ المبنى', true); return; }
    toast('تم إضافة المبنى');
    setOpen(false);
    setForm({ name: '', city: 'دبي', area: '', address: '', notes: '' });
    load();
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">المباني والوحدات</div>
          <div className="sub">كل مبنى فيه شقق، وكل شقة فيها غرف، وكل غرفة بمستأجريها</div>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> مبنى جديد</button>
      </div>

      {rows.length === 0 && <Card><Empty title="مفيش مباني لسه" hint="ابدأ بإضافة أول مبنى." /></Card>}

      <div className="grid g-2">
        {rows.map((b) => {
          const units = b.units || [];
          const rooms = units.flatMap((u: any) => u.rooms || []);
          const occRooms = rooms.filter((r: any) => r.status === 'occupied').length;
          const rentRoll = rooms.reduce((s: number, r: any) => s + (r.tenants || []).filter((t: any) => t.status === 'active').reduce((x: number, t: any) => x + Number(t.rent_amount), 0), 0)
            + units.filter((u: any) => u.status === 'occupied' && (u.rooms || []).length === 0).reduce((s: number, u: any) => s + Number(u.monthly_rent || 0), 0);
          const p = rooms.length ? (occRooms / rooms.length) * 100 : 0;
          return (
            <Link key={b.id} to={`/buildings/${b.id}`}>
              <Card className="card" style={{ padding: 0 }}>
                <div style={{ display: 'flex', gap: 14, padding: 20 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 15, background: 'var(--navy)', display: 'grid', placeItems: 'center', color: '#C79B3B', flex: '0 0 auto' }}>
                    <Building2 size={24} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 17, fontWeight: 700 }}>{b.name}</div>
                      <ArrowLeft size={16} style={{ color: 'var(--muted)' }} />
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                      <MapPin size={13} /> {b.area ? b.area + '، ' : ''}{b.city}
                    </div>
                    <div style={{ display: 'flex', gap: 18, marginTop: 14, flexWrap: 'wrap' }}>
                      <div><div style={{ fontSize: 11.5, color: 'var(--muted)' }}>شقق</div><div style={{ fontWeight: 700 }}>{units.length}</div></div>
                      <div><div style={{ fontSize: 11.5, color: 'var(--muted)' }}>غرف</div><div style={{ fontWeight: 700 }}>{rooms.length}</div></div>
                      <div><div style={{ fontSize: 11.5, color: 'var(--muted)' }}>إيجار شهري</div><div style={{ fontWeight: 700, color: 'var(--ok)' }}>{money(rentRoll)}</div></div>
                    </div>
                    <div style={{ marginTop: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--muted)', marginBottom: 5 }}>
                        <span>إشغال الغرف</span><span>{pct(p)}</span>
                      </div>
                      <Progress value={p} />
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="مبنى جديد"
        footer={<><button className="btn btn-primary" onClick={save} disabled={busy}>حفظ</button><button className="btn" onClick={() => setOpen(false)}>إلغاء</button></>}>
        <Field label="اسم المبنى"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="بناية النخيل" /></Field>
        <div className="form-grid">
          <Field label="المدينة"><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label="المنطقة"><input className="input" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="ديرة" /></Field>
        </div>
        <Field label="العنوان"><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        <Field label="ملاحظات"><textarea className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
      </Modal>
    </div>
  );
}
