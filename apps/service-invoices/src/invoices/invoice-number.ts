export function formatInvoiceNumber(invoiceNo: number): string {
  return `INV-${String(invoiceNo).padStart(6, '0')}`;
}

// lets people search "INV-000123", "inv123" or "INV-123"
export function parseInvoiceNumber(text: string): number | undefined {
  const match = /^INV-?0*(\d{1,9})$/i.exec(text.trim());
  return match ? Number(match[1]) : undefined;
}
