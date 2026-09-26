// ============================================
// SHARED HELPERS
// ============================================
export const DEFAULT_SECURITY_QUESTION = "Your mother's maiden name?";

export function generateInvoiceNumber(branchId: string): string {
  const prefix = branchId === 'branch-1' ? 'MAS' : 'IGA';
  const timestamp = Date.now().toString().slice(-5);
  return `INV-${prefix}-${timestamp}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function snapQty(qty: number): number {
  return Math.round((Number(qty) || 0) * 10000) / 10000;
}

export function formatQuantity(qty: number): string {
  return String(snapQty(qty));
}