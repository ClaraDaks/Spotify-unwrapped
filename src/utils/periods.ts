export type PresetId = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'year' | 'all';
export type Period = { id: PresetId } | { id: 'custom'; from: string; to: string };
export interface Range { from: number; to: number; prevFrom?: number; prevTo?: number; label: string; prevLabel?: string }

export const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'today', label: 'Today' }, { id: 'yesterday', label: 'Yesterday' }, { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' }, { id: 'month', label: 'This Month' }, { id: 'year', label: 'This Year' }, { id: 'all', label: 'All Time' },
];

// Ranges are calendar days in local time; comparisons cover the same elapsed span.
export function toRange(p: Period): Range {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), t = now.getTime();
  const day = (n: number) => new Date(y, m, d + n).getTime();
  const ago = (n: number) => new Date(y, m, d - n, now.getHours(), now.getMinutes()).getTime();
  switch (p.id) {
    case 'today': return { from: day(0), to: day(1), prevFrom: day(-1), prevTo: ago(1), label: 'Today', prevLabel: 'yesterday by now' };
    case 'yesterday': return { from: day(-1), to: day(0), prevFrom: day(-2), prevTo: day(-1), label: 'Yesterday', prevLabel: 'the day before' };
    case '7d': return { from: day(-6), to: day(1), prevFrom: day(-13), prevTo: ago(7), label: 'Last 7 days', prevLabel: 'the 7 days before' };
    case '30d': return { from: day(-29), to: day(1), prevFrom: day(-59), prevTo: ago(30), label: 'Last 30 days', prevLabel: 'the 30 days before' };
    case 'month': {
      const from = new Date(y, m, 1).getTime(), prevFrom = new Date(y, m - 1, 1).getTime();
      return { from, to: day(1), prevFrom, prevTo: Math.min(from, prevFrom + (t - from)), label: 'This month', prevLabel: 'last month by now' };
    }
    case 'year': {
      const from = new Date(y, 0, 1).getTime(), prevFrom = new Date(y - 1, 0, 1).getTime();
      return { from, to: day(1), prevFrom, prevTo: prevFrom + (t - from), label: 'This year', prevLabel: 'last year by now' };
    }
    case 'all': return { from: 0, to: day(1), label: 'All time' };
    case 'custom': {
      const end = new Date(`${p.to}T00:00`);
      end.setDate(end.getDate() + 1);
      return { from: new Date(`${p.from}T00:00`).getTime(), to: end.getTime(), label: p.from === p.to ? p.from : `${p.from} to ${p.to}` };
    }
  }
}

export const query = (r: Range) =>
  [`from=${r.from}`, `to=${r.to}`, r.prevFrom != null && `prevFrom=${r.prevFrom}`, r.prevTo != null && `prevTo=${r.prevTo}`].filter(Boolean).join('&');
