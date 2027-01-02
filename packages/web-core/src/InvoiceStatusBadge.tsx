import type { InvoiceStatus } from '@mini-erp/contracts';
import { Badge, type BadgeTone } from '@mini-erp/ui';

const looks: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: 'Draft', tone: 'gray' },
  SENT: { label: 'Sent', tone: 'blue' },
  PAID: { label: 'Paid', tone: 'green' },
  CANCELLED: { label: 'Cancelled', tone: 'gray' },
};

export function invoiceStatusLabel(status: InvoiceStatus): string {
  return looks[status].label;
}

// overdue isn't stored, so a sent invoice past its due date gets its own red badge here
export function InvoiceStatusBadge({
  status,
  isOverdue = false,
}: {
  status: InvoiceStatus;
  isOverdue?: boolean;
}) {
  if (status === 'SENT' && isOverdue) return <Badge tone="red">Overdue</Badge>;
  const { label, tone } = looks[status];
  return (
    <Badge
      tone={tone}
      className={status === 'CANCELLED' ? 'text-gray-500 line-through' : undefined}
    >
      {label}
    </Badge>
  );
}
