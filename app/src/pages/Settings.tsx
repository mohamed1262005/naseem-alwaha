import React, { useEffect, useState } from 'react';
import { Save, KeyRound, Trash2, ShieldCheck, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Card, Field, toast, Badge } from '../components/ui';

export default function SettingsPage() {
  const { settings, refreshSettings, session } = useAuth();
  const [form, setForm] = useState({ org_name: '', org_name_en: '', owner_name: '', whatsapp_number: '', reminder_days_before: 2, demo_mode: true, ai_enabled: false, brand_color: '#0F2B46', accent_color: '#C79B3B', logo_url: '' });
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (settings) setForm({
      org_name: settings.org_name || '', org_name_en: (settings as any).org_name_en || '', owner_name: settings.owner_name || '',
      whatsapp_number: settings.whatsapp_number || '', reminder_days_before: settings.reminder_days_before ?? 2,
      demo_mode: settings.demo_mode, ai_enabled: settings.ai_enabled,
      brand_color: (settings as any).brand_color || '#0F2B46', accent_color: (settings as any).accent_color || '#C79B3B',
      logo_url: (settings as any).logo_url || '',
    });
  }, [settings]);

  async function save() {
    setBusy(true);
    const { error } = await supabase.from('settings').update({
      org_name: form.org_name, org_name_en: form.org_name_en, owner_name: form.owner_name, whatsapp_number: form.whatsapp_number,
      reminder_days_before: Number(form.reminder_days_before) || 2, demo_mode: form.demo_mode, ai_enabled: form.ai_enabled,
      brand_color: form.brand_color, accent_color: form.accent_color, logo_url: form.logo_url || null,
      updated_at: new Date().toISOString(),
    }).eq('id', 1);
    setBusy(false);
    if (error) { toast('مش قادر أحفظ الإعدادات', true); return; }
    toast('تم الحفظ'); refreshSettings();
  }

  async function uploadLogo(file: File) {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const path = 'logo-' + Date.now() + '.' + ext;
    const { error } = await supabase.storage.from('brand').upload(path, file, { upsert: true, contentType: file.type });
    if (error) { toast('مش قادر أرفع الشعار', true); return; }
    const { data } = supabase.storage.from('brand').getPublicUrl(path);
    await supabase.from('settings').update({ logo_url: data.publicUrl }).eq('id', 1);
    setForm({ ...form, logo_url: data.publicUrl });
    toast('تم رفع الشعار');
    refreshSettings();
  }

  async function removeLogo() {
    await supabase.from('settings').update({ logo_url: null }).eq('id', 1);
    setForm({ ...form, logo_url: '' });
    refreshSettings();
    toast('تم حذف الشعار');
  }

  async function changePassword() {
    if (pw.length < 8) { toast('كلمة المرور ٨ حروف على الأقل', true); return; }
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast('مش قادر أغير كلمة المرور', true); return; }
    setPw(''); toast('تم تغيير كلمة المرور');
  }

  async function resetDemo() {
    if (!confirm('هيتحذف كل المستأجرين والفواتير والمصاريف وطلبات الصيانة. متأكد؟')) return;
    const { error } = await supabase.rpc('reset_business_data');
    if (error) { toast('مش قادر أمسح البيانات', true); return; }
    toast('تم مسح البيانات التجريبية');
    refreshSettings();
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="h1">الإعدادات</div>
          <div className="sub">بيانات المكتب، حساب الأدمن، وإدارة البيانات</div>
        </div>
      </div>

      <div className="grid g-side">
        <div className="grid" style={{ gap: 16 }}>
          <Card>
            <div className="card-head"><div className="card-title">الهوية والشعار</div><Badge>قابل للتغيير في أي وقت</Badge></div>
            <div className="card-body">
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
                <div style={{ width: 72, height: 72, borderRadius: 18, border: '1px solid var(--line)', background: 'var(--surface-2)', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                  {form.logo_url ? <img src={form.logo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span style={{ fontSize: 11, color: 'var(--muted)' }}>لا يوجد شعار</span>}
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 8 }}>ارفع شعار الشركة (PNG أو SVG بخلفية شفافة أفضل)، وهيظهر في القائمة وصفحة العرض والتطبيق.</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      رفع شعار
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
                    </label>
                    {form.logo_url && <button className="btn btn-sm btn-danger" onClick={removeLogo}>حذف الشعار</button>}
                  </div>
                </div>
              </div>
              <div className="form-grid">
                <Field label="لون الهوية الأساسي">
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={form.brand_color} onChange={(e) => setForm({ ...form, brand_color: e.target.value })} style={{ width: 46, height: 38, border: '1px solid var(--line)', borderRadius: 10, background: 'none' }} />
                    <input className="input" dir="ltr" value={form.brand_color} onChange={(e) => setForm({ ...form, brand_color: e.target.value })} />
                  </div>
                </Field>
                <Field label="لون التمييز">
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} style={{ width: 46, height: 38, border: '1px solid var(--line)', borderRadius: 10, background: 'none' }} />
                    <input className="input" dir="ltr" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} />
                  </div>
                </Field>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>اضغط «حفظ الإعدادات» تحت لتطبيق الألوان.</div>
            </div>
          </Card>

          <Card>
            <div className="card-head"><div className="card-title">بيانات المكتب</div></div>
            <div className="card-body">
              <div className="form-grid">
                <Field label="اسم المكتب بالعربي"><input className="input" value={form.org_name} onChange={(e) => setForm({ ...form, org_name: e.target.value })} /></Field>
                <Field label="الاسم بالإنجليزي"><input className="input" dir="ltr" value={form.org_name_en} onChange={(e) => setForm({ ...form, org_name_en: e.target.value })} /></Field>
                <Field label="اسم المسؤول"><input className="input" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} /></Field>
                <Field label="رقم واتساب المكتب"><input className="input" dir="ltr" value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} placeholder="+9715xxxxxxxx" /></Field>
                <Field label="التذكير قبل الاستحقاق (أيام)"><input className="input" type="number" min={0} max={14} value={form.reminder_days_before} onChange={(e) => setForm({ ...form, reminder_days_before: Number(e.target.value) })} /></Field>
              </div>
              <button className="btn btn-primary" onClick={save} disabled={busy}><Save size={15} /> حفظ الإعدادات</button>
            </div>
          </Card>

          <Card>
            <div className="card-head"><div className="card-title">حساب الأدمن</div><Badge tone="ok"><ShieldCheck size={12} /> حساب واحد فقط</Badge></div>
            <div className="card-body">
              <div style={{ fontSize: 13, marginBottom: 14 }}>
                البريد: <b dir="ltr">{session?.user?.email}</b>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                  التسجيل مغلق: محدش يقدر يعمل حساب جديد. البيانات كلها محمية بصلاحيات على مستوى قاعدة البيانات، وأي حد غير الأدمن مش بيشوف حاجة.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <Field label="كلمة مرور جديدة"><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="٨ حروف على الأقل" /></Field>
                </div>
                <button className="btn" onClick={changePassword} style={{ marginBottom: 14 }}><KeyRound size={15} /> تغيير</button>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <Card>
            <div className="card-head"><div className="card-title">البيانات</div></div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>بيانات تجريبية</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>تظهر لافتة تنبيه في اللوحة</div>
                </div>
                <button className={'btn btn-sm ' + (form.demo_mode ? 'btn-gold' : '')} onClick={() => setForm({ ...form, demo_mode: !form.demo_mode })}>
                  {form.demo_mode ? 'مفعّلة' : 'مقفولة'}
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>التحليل الذكي</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>تشغيل التحليل بالذكاء الاصطناعي</div>
                </div>
                <button className={'btn btn-sm ' + (form.ai_enabled ? 'btn-gold' : '')} onClick={() => setForm({ ...form, ai_enabled: !form.ai_enabled })}>
                  {form.ai_enabled ? 'مفعّل' : 'مقفول'}
                </button>
              </div>
              <button className="btn btn-danger btn-block" onClick={resetDemo}><Trash2 size={15} /> مسح كل البيانات التجريبية</button>
            </div>
          </Card>

          <Card>
            <div className="card-head"><div className="card-title">عن المنصة</div><Info size={16} style={{ color: 'var(--muted)' }} /></div>
            <div className="card-body" style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2 }}>
              أملاك — منصة إدارة عقارات وإيجارات. كل المبالغ بالدرهم الإماراتي.
              <br />البيانات محفوظة في قاعدة بيانات آمنة، والوصول مقصور على حساب الأدمن.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
