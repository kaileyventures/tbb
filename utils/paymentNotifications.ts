import type { PurchaseEntry } from '@/types/admin';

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
 * Balance = sum of Pending/Partial purchase amounts.
 * Timer runs from the supplier's most recent entry date, so a part
 * payment recorded today pushes the reminder to the same day next week.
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
    const open = entries.filter(e => e.payment_status !== 'Paid');
    const balance = open.reduce((s, e) => s + (Number(e.total_amount) || 0), 0);
    if (balance <= 0) continue;
    const lastPaymentDate = entries.map(e => e.date).sort().at(-1)!;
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

/** Apply a part payment oldest-first. Returns updated entries. */
export function applyPartPayment(entries: PurchaseEntry[], amount: number, todayISO: string): PurchaseEntry[] {
  let remaining = amount;
  const open = entries.filter(e => e.payment_status !== 'Paid')
    .sort((a, b) => a.date.localeCompare(b.date));
  const touched = new Map<string, PurchaseEntry>();
  for (const e of open) {
    if (remaining <= 0) break;
    const cut = Math.min(remaining, Number(e.total_amount) || 0);
    remaining -= cut;
    const left = (Number(e.total_amount) || 0) - cut;
    touched.set(e.id, {
      ...e, total_amount: left, unit_price: left, date: todayISO,
      payment_status: left <= 0 ? 'Paid' : 'Partial',
    });
  }
  return entries.map(e => touched.get(e.id) || e);
}
