import { Badge } from '@/components/ui/badge';
import { EVENT_STATUS_META, ORDER_STATUS_META } from '@/lib/constants';
import type { EventStatus, OrderStatus, TicketStatus } from '@/types/api';

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const meta = EVENT_STATUS_META[status] ?? { label: status, variant: 'neutral' as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? { label: status, variant: 'neutral' as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  if (status === 'valid') {
    return <Badge variant="success">Aktif / Valid</Badge>;
  }
  if (status === 'used') {
    return <Badge variant="info">Sudah Digunakan</Badge>;
  }
  if (status === 'cancelled') {
    return <Badge variant="danger">Dibatalkan</Badge>;
  }
  return <Badge variant="neutral">{status}</Badge>;
}
