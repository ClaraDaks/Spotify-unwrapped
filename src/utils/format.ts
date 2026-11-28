export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const num = (n: number) => n.toLocaleString('en-US');
export const duration = (m: number) => (m < 60 ? `${m} min` : `${num(Math.floor(m / 60))}h ${String(m % 60).padStart(2, '0')}m`);
export const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
export const date = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const time = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const dayLabel = (key: string) => date(new Date(`${key}T12:00`).getTime());
export const plural = (n: number, w: string) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
export function tick(key: string) {
  if (/^\d{4}-\d\d-\d\d$/.test(key)) return new Date(`${key}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (/^\d{4}-\d\d$/.test(key)) return new Date(`${key}-01T12:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  return key;
}
