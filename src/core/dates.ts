export const cycles = ['weekly', 'monthly', 'quarterly', 'annual', 'custom'] as const;
export type Cycle = typeof cycles[number];
const dayMs = 86_400_000;

function asDate(iso: string) {
  return new Date(iso + 'T00:00:00.000Z');
}

export function validDate(iso: string) {
  if (!/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(iso)) return false;
  const date = asDate(iso);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso;
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function todayISO(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

export function addDays(start: string, days: number) {
  return iso(new Date(asDate(start).getTime() + days * dayMs));
}

export function daysBetween(from: string, to: string) {
  return (asDate(to).getTime() - asDate(from).getTime()) / dayMs;
}

export function occurrence(anchor: string, cycle: Cycle, count: number, customDays = 1) {
  if (cycle === 'weekly' || cycle === 'custom') return addDays(anchor, count * (cycle === 'weekly' ? 7 : customDays));
  const base = asDate(anchor);
  const month = base.getUTCMonth() + count * ({ monthly: 1, quarterly: 3, annual: 12 }[cycle]);
  const year = base.getUTCFullYear();
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(year, month, Math.min(last, base.getUTCDate()))));
}

export function nextOccurrence(anchor: string, cycle: Cycle, today: string, customDays = 1) {
  if (anchor >= today) return anchor;
  if (cycle === 'weekly' || cycle === 'custom') {
    const interval = cycle === 'weekly' ? 7 : customDays;
    return addDays(anchor, Math.ceil(daysBetween(anchor, today) / interval) * interval);
  }
  const months = (Number(today.slice(0, 4)) - Number(anchor.slice(0, 4))) * 12
    + Number(today.slice(5, 7)) - Number(anchor.slice(5, 7));
  const count = Math.floor(months / ({ monthly: 1, quarterly: 3, annual: 12 }[cycle]));
  const candidate = occurrence(anchor, cycle, count);
  return candidate >= today ? candidate : occurrence(anchor, cycle, count + 1);
}

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export function formatDate(date: string | null) {
  return date ? dateFormat.format(asDate(date)) : '—';
}
