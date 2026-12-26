const nf0 = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

import { currentLang } from './prefs';

export function money(n: number | null | undefined, decimals = 0): string {
  const v = Number(n || 0);
  const amount = decimals ? nf2.format(v) : nf0.format(Math.round(v));
  return currentLang === 'en' ? amount + ' dirhams' : amount + ' درهم';
}

export function num(n: number | null | undefined): string {
  return nf0.format(Number(n || 0));
}

export function pct(n: number): string {
  return Math.round(n) + '٪';
}

const dfLong = new Intl.DateTimeFormat('ar-AE-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const dfShort = new Intl.DateTimeFormat('ar-AE-u-nu-latn', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dfMonth = new Intl.DateTimeFormat('ar-AE-u-nu-latn', { month: 'long', year: 'numeric' });
const dfMonthShort = new Intl.DateTimeFormat('ar-AE-u-nu-latn', { month: 'short' });

export function fmtDate(d?: string | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '—';
  return dfLong.format(dt);
}
export function fmtDateShort(d?: string | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '—';
  return dfShort.format(dt);
}
export function fmtMonth(d?: string | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '—';
  return dfMonth.format(dt);
}
export function fmtMonthShort(d?: string | null): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '—';
  return dfMonthShort.format(dt);
}
export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
export function daysBetween(a: string, b: string): number {
  const d1 = new Date(a).getTime();
  const d2 = new Date(b).getTime();
  return Math.round((d2 - d1) / 86400000);
}
export function daysLate(dueDate: string): number {
  return Math.max(0, daysBetween(dueDate, todayISO()));
}
export function monthStart(d = new Date()): string {
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}
export function addMonths(iso: string, n: number): string {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth() + n, 1).toISOString().slice(0, 10);
}

/** Normalise a UAE/GCC phone number to international digits for wa.me */
export function waNumber(phone: string): string {
  let p = (phone || '').replace(/[^\d+]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('00')) p = p.slice(2);
  if (p.startsWith('0')) p = '971' + p.slice(1);
  if (p.startsWith('5') && p.length === 9) p = '971' + p;
  return p;
}
export function waLink(phone: string, text: string): string {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
}
export function initials(name: string): string {
  const parts = (name || '').trim().split(/\s+/);
  return (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
}
export function statusLabel(s: string): string {
  const map: Record<string, string> = {
    paid: 'مدفوع', partial: 'مدفوع جزئياً', unpaid: 'غير مدفوع', late: 'متأخر', void: 'ملغي',
    occupied: 'مأهولة', vacant: 'فاضية', maintenance: 'صيانة',
    active: 'نشط', ended: 'منتهي',
    new: 'جديد', assigned: 'مُسند', in_progress: 'قيد التنفيذ', done: 'منتهي', cancelled: 'ملغي',
    low: 'منخفضة', normal: 'عادية', urgent: 'عاجل',
    queued: 'في الانتظار', sent: 'تم الإرسال', failed: 'فشل', skipped: 'تم التخطي',
  };
  return map[s] || s;
}
export function invoiceTone(s: string): 'ok' | 'warn' | 'danger' | 'info' | '' {
  if (s === 'paid') return 'ok';
  if (s === 'partial') return 'warn';
  if (s === 'late') return 'danger';
  if (s === 'unpaid') return 'info';
  return '';
}
