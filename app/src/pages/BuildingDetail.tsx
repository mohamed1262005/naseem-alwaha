import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Plus, DoorOpen, BedDouble, MapPin, Eye, EyeOff, Phone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card, Modal, Field, toast, Empty } from '../components/ui';
import { StatusBadge } from '../components/StatusBadge';
import { money } from '../lib/format';

export default function BuildingDetail() {
  const { id } = useParams();
  const [b, setB] = useState<any>(null);
  const [unitModal, setUnitModal] = useState(false);
  const [roomModal, setRoomModal] = useState<string | null>(null);
  const [uForm, setUForm] = useState({ code: '', floor: 1, bedrooms: 1, size_sqm: '', monthly_rent: '', status: 'vacant' });
  const [rForm, setRForm] = useState({ code: '', capacity: 1, monthly_rent: '', status: 'vacant' });

  async function load() {
    const { data } = await supabase
      .from('buildings')
      .select('*, units(*, rooms(*, tenants(id,full_name,phone,status,contract_end,rent_amount)))')
      .eq('id', id)
      .maybeSingle();
    if (data) {
      data.units = (data.units || []).sort((x: any, y: any) => x.code.localeCompare(y.code));
      data.units.forEach((u: any) => (u.rooms = (u.rooms || []).sort((x: any, y: any) => x.code.localeCompare(y.code))));
      setB(data);
    }
  }
  useEffect(() => { load(); }, [id]);

  async function addUnit() {
    if (!uForm.code.trim()) { toast('اكتب كود الشقة', true); return; }
    const { error } = await supabase.from('units').insert({
      building_id: id, code: uForm.code, floor: Number(uForm.floor) || 1, bedrooms: Number(uForm.bedrooms) || 1,
      size_sqm: uForm.size_sqm ? Number(uForm.size_sqm) : null, monthly_rent: uForm.monthly_rent ? Number(uForm.monthly_rent) : null,
      status: uForm.status,
    });
    if (error) { toast('مش قادر أضيف الشقة', true); return; }
    toast('تمت إضافة الشقة'); setUnitModal(false); setUForm({ code: '', floor: 1, bedrooms: 1, size_sqm: '', monthly_rent: '', status: 'vacant' }); load();
  }

  async function addRoom() {
    if (!roomModal) return;
    if (!rForm.code.trim()) { toast('اكتب اسم الغرفة', true); return; }
    const { error } = await supabase.from('rooms').insert({
      unit_id: roomModal, code: rForm.code, capacity: Number(rForm.capacity) || 1,
      monthly_rent: Number(rForm.monthly_rent) || 0, status: rForm.status,
    });
    if (error) { toast('مش قادر أضيف الغرفة', true); return; }
    toast('تمت إضافة الغرفة'); setRoomModal(null); setRForm({ code: '', capacity: 1, monthly_rent: '', status: 'vacant' }); load();
  }

  async function toggleListing(table: 'units' | 'rooms', row: any) {
    const { error } = await supabase.from(table).update({ listing_visible: !row.listing_visible }).eq('id', row.id);
    if (error) { toast('مش قادر أعدّل العرض', true); return; }
    load();
  }

  if (!b) return <div className="page"><div className="skeleton" style={{ height: 120 }} /></div>;

  const rooms = (b.units || []).flatMap((u: any) => u.rooms || []);
  const occ = rooms.filter((r: any) => r.status === 'occupied').length;

  return (
    <div className="page">
      <Link to="/buildings" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}><ArrowRight size={15} /> كل المباني</Link>
      <div className="page-head">
        <div>
          <div className="h1">{b.name}</div>
          <div className="sub" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <MapPin size={13} /> {b.address || `${b.area || ''}، ${b.city || ''}`} · {b.units.length} شقة · {rooms.length} غرفة · {occ} مأهولة
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setUnitModal(true)}><Plus size={16} /> شقة جديدة</button>
      </div>

      {b.units.length === 0 && <Card><Empty title="مفيش شقق في المبنى" hint="أضف أول شقة." /></Card>}

      <div className="grid" style={{ gap: 16 }}>
        {b.units.map((u: any) => (
          <Card key={u.id}>
            <div className="card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--navy)' }}>
                  <DoorOpen size={19} />
                </div>
                <div>
                  <div className="card-title">شقة {u.code}</div>
                  <div className="card-sub">
                    الدور {u.floor} · {u.bedrooms || '—'} غرف · {u.size_sqm ? u.size_sqm + ' م²' : '—'} · {u.monthly_rent ? money(u.monthly_rent) + ' / شهر' : 'إيجار بالغرفة'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatusBadge status={u.status} />
                <button className="icon-btn" title={u.listing_visible ? 'ظاهر في العرض العام' : 'مخفي من العرض العام'} onClick={() => toggleListing('units', u)}>
                  {u.listing_visible ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
                <button className="btn btn-sm" onClick={() => setRoomModal(u.id)}><Plus size={14} /> غرفة</button>
              </div>
            </div>
            <div className="card-body" style={{ paddingTop: 8 }}>
              {(u.rooms || []).length === 0 && <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>الشقة من غير غرف مسجلة.</div>}
              {(u.rooms || []).map((r: any) => {
                const t = (r.tenants || []).find((x: any) => x.status === 'active') || (r.tenants || [])[0];
                return (
                  <div className="list-row" key={r.id}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
                      <BedDouble size={16} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{r.code}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {r.capacity} أفراد · {money(r.monthly_rent)} / شهر
                        {t ? <> · <span style={{ color: 'var(--ink-2)' }}>{t.full_name}</span></> : null}
                      </div>
                    </div>
                    {t && <Link to={`/tenants/${t.id}`} className="btn btn-sm"><Phone size={13} /> الملف</Link>}
                    <StatusBadge status={r.status} />
                    <button className="icon-btn" onClick={() => toggleListing('rooms', r)} title={r.listing_visible ? 'ظاهرة في العرض العام' : 'مخفية من العرض العام'}>
                      {r.listing_visible ? <Eye size={15} /> : <EyeOff size={15} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>

      <Modal open={unitModal} onClose={() => setUnitModal(false)} title="شقة جديدة"
        footer={<><button className="btn btn-primary" onClick={addUnit}>حفظ</button><button className="btn" onClick={() => setUnitModal(false)}>إلغاء</button></>}>
        <div className="form-grid">
          <Field label="كود الشقة"><input className="input" value={uForm.code} onChange={(e) => setUForm({ ...uForm, code: e.target.value })} placeholder="A-103" /></Field>
          <Field label="الدور"><input className="input" type="number" value={uForm.floor} onChange={(e) => setUForm({ ...uForm, floor: Number(e.target.value) })} /></Field>
          <Field label="عدد غرف النوم"><input className="input" type="number" value={uForm.bedrooms} onChange={(e) => setUForm({ ...uForm, bedrooms: Number(e.target.value) })} /></Field>
          <Field label="المساحة (م²)"><input className="input" type="number" value={uForm.size_sqm} onChange={(e) => setUForm({ ...uForm, size_sqm: e.target.value })} /></Field>
          <Field label="إيجار الشقة بالشهر (اختياري)"><input className="input" type="number" value={uForm.monthly_rent} onChange={(e) => setUForm({ ...uForm, monthly_rent: e.target.value })} /></Field>
          <Field label="الحالة">
            <select className="input" value={uForm.status} onChange={(e) => setUForm({ ...uForm, status: e.target.value })}>
              <option value="vacant">فاضية</option><option value="occupied">مأهولة</option><option value="maintenance">صيانة</option>
            </select>
          </Field>
        </div>
      </Modal>

      <Modal open={!!roomModal} onClose={() => setRoomModal(null)} title="غرفة جديدة"
        footer={<><button className="btn btn-primary" onClick={addRoom}>حفظ</button><button className="btn" onClick={() => setRoomModal(null)}>إلغاء</button></>}>
        <div className="form-grid">
          <Field label="اسم الغرفة"><input className="input" value={rForm.code} onChange={(e) => setRForm({ ...rForm, code: e.target.value })} placeholder="غرفة 3" /></Field>
          <Field label="عدد الأفراد"><input className="input" type="number" value={rForm.capacity} onChange={(e) => setRForm({ ...rForm, capacity: Number(e.target.value) })} /></Field>
          <Field label="إيجار الغرفة بالشهر"><input className="input" type="number" value={rForm.monthly_rent} onChange={(e) => setRForm({ ...rForm, monthly_rent: e.target.value })} /></Field>
          <Field label="الحالة">
            <select className="input" value={rForm.status} onChange={(e) => setRForm({ ...rForm, status: e.target.value })}>
              <option value="vacant">فاضية</option><option value="occupied">مأهولة</option><option value="maintenance">صيانة</option>
            </select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}
