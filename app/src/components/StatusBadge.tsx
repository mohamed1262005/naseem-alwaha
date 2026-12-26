import React from 'react';
import { Badge } from './ui';
import { statusLabel } from '../lib/format';

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'paid' || status === 'occupied' || status === 'active' || status === 'done' || status === 'sent' ? 'ok'
    : status === 'late' || status === 'urgent' || status === 'maintenance' || status === 'failed' ? 'danger'
    : status === 'partial' || status === 'in_progress' || status === 'assigned' || status === 'queued' ? 'warn'
    : status === 'unpaid' || status === 'new' ? 'info'
    : '';
  return <Badge tone={tone}>{statusLabel(status)}</Badge>;
}
