import React, { useEffect, useState } from 'react';
import { X, Inbox } from 'lucide-react';

export function Card({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <div className={'card ' + className} style={style}>{children}</div>;
}

export function Badge({ tone = '', children }: { tone?: string; children: React.ReactNode }) {
  return <span className={'badge ' + tone}>{children}</span>;
}

export function Empty({ title, hint, icon }: { title: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="ic">{icon || <Inbox size={22} />}</div>
      <div style={{ fontWeight: 600, color: 'var(--ink-2)' }}>{title}</div>
      {hint && <div style={{ marginTop: 6 }}>{hint}</div>}
    </div>
  );
}

export function Modal({
  open, onClose, title, children, footer, wide,
}: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={wide ? { width: 'min(880px,100%)' } : undefined}>
        <div className="modal-head">
          <div className="card-title">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق"><X size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

let pushToast: (m: string, err?: boolean) => void = () => {};
export function toast(m: string, err = false) { pushToast(m, err); }

export function ToastHost() {
  const [t, setT] = useState<{ m: string; err: boolean } | null>(null);
  useEffect(() => {
    pushToast = (m, err = false) => {
      setT({ m, err });
      window.setTimeout(() => setT(null), 2800);
    };
  }, []);
  if (!t) return null;
  return <div className={'toast ' + (t.err ? 'err' : '')}>{t.m}</div>;
}

export function Spinner() { return <span className="spinner" />; }

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={o.value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return <div className="progress"><span style={{ width: Math.min(100, Math.max(0, value)) + '%' }} /></div>;
}
