import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Spinner } from '../components/ui';
import { BrandLogo } from '../components/Brand';

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setErr('البريد أو كلمة المرور غير صحيحة'); return; }
    nav('/', { replace: true });
  }

  return (
    <div className="login-wrap">
      <div className="login-art">
        <div>
          <div className="brand" style={{ marginBottom: 40 }}>
            <BrandLogo size={44} />
            <div>
              <div className="brand-name">إدارة الأملاك</div>
              <div className="brand-sub">إدارة العقارات والإيجارات</div>
            </div>
          </div>
          <h2>كل مبنى وشقة وغرفة ومستأجر في مكان واحد</h2>
          <p>من الدفعات المتأخرة إلى طلب صيانة في غرفة، ومن عقد ينتهي الشهر القادم إلى تحليل للأرباح: لوحة واحدة تدير بها الأملاك.</p>
          <div className="login-points">
            {[
              ['المباني والشقق والغرف', 'شجرة كاملة لكل مبنى، وكل غرفة بمستأجريها ومواعيد عقودهم.'],
              ['الدفعات والمتأخرات', 'من دفع ومن لم يدفع ومن تأخر، مع تاريخ التسجيل وتاريخ انتهاء العقد.'],
              ['صيانة مربوطة بالعقار', 'طلب صيانة لغرفة معينة، يوصَل لشركة الصيانة ويتابع حتى ينتهي.'],
            ].map(([t, d]) => (
              <div className="login-point" key={t}>
                <span style={{ width: 8, height: 8, borderRadius: 9, background: '#C79B3B', marginTop: 7, flex: '0 0 auto' }} />
                <div><b>{t}</b>{d}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 12, color: '#8FA6B8' }}>© 2026 أملاك لإدارة العقارات</div>
      </div>

      <div className="login-side">
        <form className="login-card" onSubmit={submit}>
          <div className="brand" style={{ marginBottom: 22 }}>
            <BrandLogo size={44} />
            <div>
              <div className="brand-name" style={{ color: 'var(--navy)' }}>دخول الأدمن</div>
              <div className="brand-sub" style={{ color: 'var(--muted)' }}>حساب واحد فقط يشوف بيانات العقارات</div>
            </div>
          </div>
          <label className="field">
            <span className="label">البريد الإلكتروني</span>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@amlak.ae" required autoComplete="username" />
          </label>
          <label className="field">
            <span className="label">كلمة المرور</span>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
          </label>
          {err && <div style={{ color: 'var(--danger)', fontSize: 12.5, marginBottom: 12 }}>{err}</div>}
          <button className="btn btn-primary btn-block" disabled={busy} style={{ height: 44 }}>
            {busy ? <Spinner /> : 'دخول'}
          </button>
          <div style={{ marginTop: 16, fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
            <a href="#/site" style={{ color: 'var(--info)', fontWeight: 600 }}>شوف صفحة العرض العام للشقق والغرف</a>
          </div>
        </form>
      </div>
    </div>
  );
}
