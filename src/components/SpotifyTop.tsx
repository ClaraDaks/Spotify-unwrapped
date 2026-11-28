import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { call, type TopItem } from '../utils/api';
import { Art, pill, Section, useMore } from './Shared';

interface Top { artists: TopItem[]; songs: TopItem[] }
const RANGES = [['short_term', 'Last 4 weeks'], ['medium_term', 'Last 6 months'], ['long_term', 'Last year']] as const;

function List({ title, items }: { title: string; items: TopItem[] }) {
  const [shown, more] = useMore(items, 10);
  return (
    <div className="bg-zinc-900 rounded-lg p-6 min-w-0">
      <h3 className="text-xl mb-4">{title}</h3>
      <ol className="space-y-2">
        {shown.map((t, i) => (
          <li key={t.id} className="flex items-center gap-3">
            <span className="w-7 text-zinc-400 flex-shrink-0">{i + 1}</span>
            <Art src={t.image} className="w-10 h-10 rounded" />
            <div className="min-w-0"><p className="truncate">{t.title}</p>{t.artist && <p className="text-sm text-zinc-400 truncate">{t.artist}</p>}</div>
          </li>
        ))}
      </ol>
      {more}
    </div>
  );
}

export function SpotifyTop() {
  const [range, setRange] = useState<string>('short_term');
  const [data, setData] = useState<Top | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const ctl = new AbortController();
    setData(null);
    setError('');
    call<Top>(`top?range=${range}`, { signal: ctl.signal }).then(setData, (e) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => ctl.abort();
  }, [range]);
  return (
    <Section id="spotify" icon={Star} title="Spotify's Own Ranking" note="Spotify's view of your favorites. It uses its own time windows and shares no play counts.">
      <div className="flex flex-wrap gap-2 mb-4">
        {RANGES.map(([id, label]) => <button key={id} aria-pressed={range === id} onClick={() => setRange(id)} className={pill(range === id)}>{label}</button>)}
      </div>
      {error && <p className="text-red-400">{error}</p>}
      {!data && !error && <p className="text-zinc-400">Loading...</p>}
      {data && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><List title="Artists" items={data.artists} /><List title="Songs" items={data.songs} /></div>}
    </Section>
  );
}
