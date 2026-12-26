import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Modal, Field, toast } from './ui';
import { money, todayISO } from '../lib/format';

export default function PaymentModal({ invoice, onClose, onDone }: { invoice: any; onClose: () => void; onDone: () => void }) {
  const remaining = Number(invoice?.amount || 0) - Number(invoice?.paid_amount || 0);
  const [amount, setAmount] = useState(String(remaining));
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState('cash');
  const [busy, setBusy] = useState(false);
  if (!invoice) return null;

  async function save() {
    const val = Number(amount);
    if (!val || val <= 0) { toast('اكتب مبلغ صحيح', true); return; }
    setBusy(true);
    const newPaid = Number(invoice.paid_amount || 0) + val;
    const status = newPaid >= Number(invoice.amount) ? 'paid' : 'partial';
    const { error } = await supabase.from('invoices').update({
      paid_amount: newPaid,
      status,
      paid_on: date,
      method,
      receipt_no: invoice.receipt_no || ('R-' + invoice.period_month.slice(2, 4) + invoice.period_month.slice(5, 7) + '-' + String(Math.floor(Math.random() * 9000) + 1000)),
    }).eq('id', invoice.id);
    setBusy(false);
    if (error) { toast('مش قادر أسجل الدفعة', true); return; }
    toast('تم تسجيل الدفعة');
    onDone();
    onClose();
  }

  return (
    <Modal open={!!invoice} onClose={onClose} title="تسجيل دفعة"
      footer={<><button className="btn btn-primary" onClick={save} disabled={busy}>تسجيل</button><button className="btn" onClick={onClose}>إلغاء</button></>}>
      <div style={{ background: 'var(--surface-2)', borderRadius: 14, padding: 14, marginBottom: 18, fontSize: 13 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ color: 'var(--muted)' }}>المستأجر</span><b>{invoice.tenants?.full_name}</b>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ color: 'var(--muted)' }}>المستحق</span><b>{money(invoice.amount)}</b>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--muted)' }}>المتبقي</span><b style={{ color: remaining > 0 ? 'var(--danger)' : 'var(--ok)' }}>{money(remaining)}</b>
        </div>
      </div>
      <div className="form-grid">
        <Field label="المبلغ المدفوع"><input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="تاريخ الدفع"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="طريقة الدفع">
          <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">نقداً</option>
            <option value="transfer">تحويل بنكي</option>
            <option value="cheque">شيك</option>
          </select>
        </Field>
      </div>
    </Modal>
  );
}
