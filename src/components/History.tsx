import { useEffect, useState } from 'react';
import { History as Icon, Search } from 'lucide-react';
import { call, type HistoryItem } from '../utils/api';
import { query, type Range } from '../utils/periods';
import { date, plural, time } from '../utils/format';
import { Art, MoreButton, Section } from './Shared';

interface Page { total: number; items: HistoryItem[] }
const len = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function History({ range, refresh }: { range: Range; refresh: number }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState<Page & { path: string }>({ total: 0, items: [], path: '' });
  const [error, setError] = useState('');
  const path = `history?${query(range)}&q=${encodeURIComponent(q)}`;

  useEffect(() => {
    const ctl = new AbortController();
    const id = setTimeout(() => {
      call<Page>(path, { signal: ctl.signal }).then((r) => { setPage({ ...r, path }); setError(''); }, (e) => { if (e.name !== 'AbortError') setError(e.message); });
    }, 200);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [path, refresh]);

  // Dropped if the search, period or first page changed while it was loading.
  const more = () => {
    const offset = page.items.length;
    call<Page>(`${page.path}&offset=${offset}`).then(
      (r) => setPage((p) => (p.path === page.path && p.items.length === offset ? { ...p, items: [...p.items, ...r.items] } : p)),
      (e) => setError(e.message),
    );
  };

  return (
    <Section id="history" icon={Icon} title="Listening History" note={plural(page.total, 'listen')}>
      <label className="flex items-center gap-3 bg-zinc-900 rounded-full px-5 py-3 mb-4">
        <Search className="w-4 h-4 text-zinc-400" />
        <input aria-label="Search history" className="bg-transparent flex-1 outline-none placeholder:text-zinc-400" placeholder="Search a song, artist or album" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {error && <p className="text-red-400">{error}</p>}
      <div className="bg-zinc-900 rounded-lg p-3 sm:p-6">
        {!page.items.length && !error && <p className="text-zinc-400">Nothing found for this period.</p>}
        {page.items.map((h, i) => (
          <div key={h.id}>
            {(i === 0 || date(page.items[i - 1].at) !== date(h.at)) && <p className="text-zinc-400 text-sm pt-4 pb-2">{date(h.at)}</p>}
            <div className="flex items-center gap-4 p-2 rounded-lg hover:bg-zinc-800">
              <span className="text-sm text-zinc-400 w-20 flex-shrink-0">{time(h.at)}</span>
              <Art src={h.image} className="w-10 h-10 rounded" />
              <div className="flex-1 min-w-0">
                <p className="truncate">{h.title}</p>
                <p className="text-sm text-zinc-400 truncate">{h.artist}{h.kind === 'episode' && ' · podcast'}</p>
              </div>
              <span className="text-sm text-zinc-400 flex-shrink-0">{h.skipped ? 'skipped at ' : ''}{h.estimated ? '~' : ''}{len(h.seconds)}</span>
            </div>
          </div>
        ))}
      </div>
      {page.items.length < page.total && <MoreButton onClick={more} />}
    </Section>
  );
}
