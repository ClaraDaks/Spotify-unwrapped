import { useState } from 'react';
import { PRESETS, type Period } from '../utils/periods';

const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function TimePeriodSelector({ selected, onChange }: { selected: Period; onChange: (p: Period) => void }) {
  const today = local(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const custom = selected.id === 'custom';
  const cls = (on: boolean) => `px-6 py-3 rounded-full transition-all ${on ? 'bg-green-500 text-black scale-105' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`;
  const pick = (a: string, b: string) => {
    const [f, t] = a <= b ? [a, b] : [b, a];
    setFrom(f);
    setTo(t);
    onChange({ id: 'custom', from: f, to: t });
  };
  // While typing a year, date inputs emit values like 0002-01-01: ignore them.
  const valid = (v: string) => v >= '2006' && v <= today;
  const input = 'bg-zinc-800 rounded-full px-4 py-2 [color-scheme:dark]';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 justify-center">
        {PRESETS.map((p) => <button key={p.id} aria-pressed={selected.id === p.id} onClick={() => onChange({ id: p.id })} className={cls(selected.id === p.id)}>{p.label}</button>)}
        <button aria-pressed={custom} onClick={() => pick(from, to)} className={cls(custom)}>Custom</button>
      </div>
      {custom && (
        <div className="flex flex-wrap items-center justify-center gap-3 text-zinc-300">
          <input aria-label="From" type="date" className={input} value={from} max={today} onChange={(e) => valid(e.target.value) && pick(e.target.value, to)} />
          to
          <input aria-label="To" type="date" className={input} value={to} max={today} onChange={(e) => valid(e.target.value) && pick(from, e.target.value)} />
        </div>
      )}
    </div>
  );
}
