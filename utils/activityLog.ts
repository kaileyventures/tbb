export interface ActivityLogEntry {
  id: string;
  at: string; // ISO timestamp
  action: string;
  detail: string;
}

const KEY = 'tbb_activity_log';
const MAX = 300;

export function readActivityLog(): ActivityLogEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}

export function logActivity(action: string, detail: string): ActivityLogEntry[] {
  const entry: ActivityLogEntry = {
    id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
    at: new Date().toISOString(),
    action,
    detail,
  };
  const next = [entry, ...readActivityLog()].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  window.dispatchEvent(new CustomEvent('tbb-activity-log'));
  return next;
}
