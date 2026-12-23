import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Clock, History, IndianRupee } from 'lucide-react';
import { readActivityLog, logActivity, type ActivityLogEntry } from '@/utils/activityLog';
import type { PurchaseEntry } from '@/types/admin';
import { buildPaymentNotifications, toISODate, addDays } from '@/utils/paymentNotifications';
import { ModernSelect } from './ModernSelect';

interface Props {
  purchases: PurchaseEntry[];
  onEnterPayment: (supplier: string, amount: number, date: string, method: string, notes: string) => void;
}

const SNOOZE_KEY = 'tbb_payment_snooze';
const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export const PaymentNotifications: React.FC<Props> = ({ purchases, onEnterPayment }) => {
  const [open, setOpen] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [log, setLog] = useState<ActivityLogEntry[]>([]);
  useEffect(() => {
    const refresh = () => setLog(readActivityLog());
    refresh();
    window.addEventListener('tbb-activity-log', refresh);
    return () => window.removeEventListener('tbb-activity-log', refresh);
  }, []);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(toISODate(new Date()));
  const [payMethod, setPayMethod] = useState('Cash');
  const [payNotes, setPayNotes] = useState('');
  const [snoozed, setSnoozed] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(SNOOZE_KEY) || '{}'); } catch { return {}; }
  });

  const today = toISODate(new Date());
  const notifications = useMemo(
    () => buildPaymentNotifications(purchases, today, snoozed),
    [purchases, today, snoozed]
  );
  const dueCount = notifications.filter(n => n.status !== 'upcoming').length;

  const snooze = (supplier: string) => {
    const next = { ...snoozed, [supplier.toLowerCase()]: addDays(today, 7) };
    setSnoozed(next);
    try { localStorage.setItem(SNOOZE_KEY, JSON.stringify(next)); } catch {}
    logActivity('Notification snoozed', `${supplier} · 1 week, next reminder ${addDays(today, 7)}`);
  };

  const color = (s: string) => s === 'overdue' ? '#f87171' : s === 'due-today' ? '#fbbf24' : '#94a3b8';

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(v => !v)} title="Payment due notifications"
        style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '6px',
          background: dueCount ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.06)',
          border: `1px solid ${dueCount ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.1)'}`,
          color: dueCount ? '#f87171' : '#94a3b8', padding: '9px 14px', borderRadius: '10px',
          fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
        <Bell size={15} />
        <span>Payments</span>
        {dueCount > 0 && (
          <span style={{ position: 'absolute', top: '-7px', right: '-7px', background: '#ef4444', color: '#fff',
            borderRadius: '999px', minWidth: '20px', height: '20px', fontSize: '11px', fontWeight: '800',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px' }}>{dueCount}</span>
        )}
      </button>

      {open && (
        <div style={{ position: 'absolute', left: 0, top: 'calc(100% + 10px)', width: '380px', maxWidth: '92vw',
          background: '#14101f', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px',
          boxShadow: '0 18px 50px rgba(0,0,0,0.55)', zIndex: 60, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)',
            fontWeight: '800', fontSize: '14px', color: '#f8fafc' }}>
            Payment Due {dueCount > 0 && <span style={{ color: '#f87171' }}>· {dueCount} due</span>}
            <button type="button" onClick={() => setShowLog(v => !v)}
              style={{ float: 'right', display: 'inline-flex', alignItems: 'center', gap: '5px',
                background: showLog ? 'rgba(245,158,11,0.2)' : 'transparent',
                border: '1px solid rgba(255,255,255,0.15)', color: '#fbbf24', borderRadius: '8px',
                padding: '4px 9px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
              <History size={12} /> {showLog ? 'Payments' : 'History Log'}
            </button>
          </div>
          {showLog ? (
            <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
              {log.length === 0 && (
                <div style={{ padding: '22px 16px', color: '#94a3b8', fontSize: '13px' }}>
                  Hale koi log nahi hai. Hun to har payment, edit te delete ethe save hovega.
                </div>
              )}
              {log.map(entry => (
                <div key={entry.id} style={{ padding: '11px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                    <b style={{ color: '#f8fafc', fontSize: '12px' }}>{entry.action}</b>
                    <span style={{ color: '#64748b', fontSize: '11px', whiteSpace: 'nowrap' }}>
                      {new Date(entry.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '3px' }}>{entry.detail}</div>
                </div>
              ))}
            </div>
          ) : (
          <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
            {notifications.length === 0 && (
              <div style={{ padding: '22px 16px', color: '#94a3b8', fontSize: '13px' }}>
                Koi balance due nahi hai. Sab clear hai.
              </div>
            )}
            {notifications.map(n => (
              <div key={n.supplier} style={{ padding: '13px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                  <b style={{ color: '#f8fafc', fontSize: '14px' }}>{n.supplier}</b>
                  <b style={{ color: color(n.status), fontSize: '14px' }}>{inr(n.balance)}</b>
                </div>
                <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '3px' }}>
                  {n.status === 'overdue' && <span style={{ color: '#f87171', fontWeight: 700 }}>Overdue by {n.daysOverdue} day{n.daysOverdue > 1 ? 's' : ''} · </span>}
                  {n.status === 'due-today' && <span style={{ color: '#fbbf24', fontWeight: 700 }}>Due today · </span>}
                  {n.status === 'upcoming' && <span>Due {n.dueDate} · </span>}
                  Last payment {n.lastPaymentDate} · {n.entryCount} open entr{n.entryCount > 1 ? 'ies' : 'y'}
                </div>
                {payFor === n.supplier ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input autoFocus type="number" min="1" max={n.balance} value={payAmount}
                        onChange={e => setPayAmount(e.target.value)} placeholder={`Amount (balance ${inr(n.balance)})`}
                        style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
                          borderRadius: '8px', color: '#fff', padding: '7px 10px', fontSize: '13px' }} />
                      <input type="date" value={payDate} onChange={e => setPayDate(e.target.value)}
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
                          borderRadius: '8px', color: '#fff', padding: '7px 8px', fontSize: '12px' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <ModernSelect value={payMethod} onChange={e => setPayMethod(e.target.value)}
                        style={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.15)',
                          borderRadius: '8px', color: '#fff', padding: '7px 8px', fontSize: '12px' }}>
                        <option>Cash</option><option>GPay</option><option>Card</option>
                        <option>Bank Transfer</option><option>Current Sale</option><option>Cheque</option>
                      </ModernSelect>
                      <input type="text" value={payNotes} onChange={e => setPayNotes(e.target.value)}
                        placeholder="Notes (optional)"
                        style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
                          borderRadius: '8px', color: '#fff', padding: '7px 10px', fontSize: '12px' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" onClick={() => {
                          const amt = Number(payAmount);
                          if (amt > 0 && amt <= n.balance) {
                            onEnterPayment(n.supplier, amt, payDate, payMethod, payNotes.trim());
                            setPayFor(null); setPayAmount(''); setPayNotes('');
                          }
                        }}
                        style={{ flex: 1, background: '#f59e0b', border: 'none', color: '#1d1033', fontWeight: 800,
                          borderRadius: '8px', padding: '8px 12px', fontSize: '12px', cursor: 'pointer' }}>
                        Save Payment Entry</button>
                      <button type="button" onClick={() => setPayFor(null)}
                        style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8',
                          borderRadius: '8px', padding: '8px 10px', fontSize: '12px', cursor: 'pointer' }}>Cancel</button>
                    </div>
                    <div style={{ color: '#64748b', fontSize: '11px' }}>
                      Entry table vich save hovegi, baad vich edit vi kar sakde ho.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => { setPayFor(n.supplier); setPayAmount(String(n.balance)); setPayDate(today); }}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'rgba(245,158,11,0.15)',
                        border: '1px solid rgba(245,158,11,0.4)', color: '#fbbf24', borderRadius: '8px',
                        padding: '6px 10px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                      <IndianRupee size={13} /> Enter Payment</button>
                    <button type="button" onClick={() => snooze(n.supplier)}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', borderRadius: '8px',
                        padding: '6px 10px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                      <Clock size={13} /> Snooze 1 Week</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          )}
        </div>
      )}
    </div>
  );
};
