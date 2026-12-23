import type { PurchaseEntry } from '@/types/admin';

export const PAYMENT_CATEGORY = 'Payment';
export const isPaymentEntry = (p: PurchaseEntry) => p.category === PAYMENT_CATEGORY;

export interface PaymentNotification {
  supplier: string;
  balance: number;
  entryCount: number;
  lastPaymentDate: string;
  dueDate: string;
  status: 'overdue' | 'due-today' | 'upcoming';
  daysOverdue: number;
}

const DAY = 86400000;
export const toISODate = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, days: number) =>
  toISODate(new Date(new Date(iso + 'T00:00:00Z').getTime() + days * DAY));

/**
 * One notification per supplier with a balance.
 * Balance = Pending/Partial purchase total minus recorded payment entries
 * (category "Payment"). Payment entries are normal ledger rows, so editing
 * or deleting one recalculates the balance automatically.
 * Timer runs from the latest payment entry, or the latest open purchase if
 * no payment was recorded yet. A payment today reminds again in 7 days.
 */
export function buildPaymentNotifications(
  purchases: PurchaseEntry[],
  todayISO: string,
  snoozedUntil: Record<string, string> = {}
): PaymentNotification[] {
  const bySupplier = new Map<string, PurchaseEntry[]>();
  for (const p of purchases) {
    const key = (p.supplier || '').trim();
    if (!key) continue;
    bySupplier.set(key, [...(bySupplier.get(key) || []), p]);
  }
  const out: PaymentNotification[] = [];
  for (const [supplier, entries] of bySupplier) {
    const open = entries.filter(e => !isPaymentEntry(e) && e.payment_status !== 'Paid');
    const due = open.reduce((s, e) => s + (Number(e.total_amount) || 0), 0);
    const payments = entries.filter(isPaymentEntry);
    const paid = payments.reduce((s, e) => s + (Number(e.total_amount) || 0), 0);
    const balance = due - paid;
    if (balance <= 0) continue;
    const lastPaymentDate = (payments.length ? payments : open).map(e => e.date).sort().at(-1)!;
    let dueDate = addDays(lastPaymentDate, 7);
    const snooze = snoozedUntil[supplier.toLowerCase()];
    if (snooze && snooze > dueDate) dueDate = snooze;
    const diff = Math.round((new Date(todayISO).getTime() - new Date(dueDate).getTime()) / DAY);
    out.push({
      supplier, balance, entryCount: open.length, lastPaymentDate, dueDate,
      status: diff > 0 ? 'overdue' : diff === 0 ? 'due-today' : 'upcoming',
      daysOverdue: Math.max(0, diff),
    });
  }
  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}
