import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { History } from './components/History';
import { pill } from './components/Shared';
import { Sidebar, type SectionId } from './components/Sidebar';
import { SpotifyTop } from './components/SpotifyTop';
import { Charts, Discoveries, Facts, Summary } from './components/StatsVisuals';
import { TimePeriodSelector } from './components/TimePeriodSelector';
import { TopAlbums } from './components/TopAlbums';
import { TopArtists } from './components/TopArtists';
import { OnReplay, TopSongs } from './components/TopSongs';
import { call, type Stats, type Status } from './utils/api';
import { date, num } from './utils/format';
import { query, toRange, type Period, type Range } from './utils/periods';

export default function App() {
  const [period, setPeriod] = useState<Period>({ id: '7d' });
  const [sort, setSort] = useState<'minutes' | 'plays'>('minutes');
  const [status, setStatus] = useState<Status | null>(null);
  const [loaded, setLoaded] = useState<{ stats: Stats; range: Range; period: Period } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState(() => new URLSearchParams(location.search).get('error') ?? '');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const files = useRef<HTMLInputElement>(null);
  // Ranges depend on the current time, so a refresh recomputes them.
  const range = useMemo(() => toRange(period), [period, refresh]);

  const loadStatus = useCallback(() => { call<Status>('status').then(setStatus, (e) => setError(e.message)); }, []);
  const reload = useCallback(() => { loadStatus(); setRefresh((n) => n + 1); }, [loadStatus]);

  useEffect(() => {
    if (location.search) window.history.replaceState(null, '', '/');
    loadStatus();
    const id = setInterval(() => { if (!document.hidden) reload(); }, 120_000);
    return () => clearInterval(id);
  }, [loadStatus, reload]);

  useEffect(() => {
    const ctl = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Artwork and genres arrive in the background: refetch until the queue is empty.
    const load = () => {
      call<Stats>(`stats?${query(range)}&sort=${sort}`, { signal: ctl.signal }).then((stats) => {
        setLoaded({ stats, range, period });
        if (stats.pending > 0 && !ctl.signal.aborted) timer = setTimeout(load, 4000);
      }).catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    };
    load();
    return () => { ctl.abort(); clearTimeout(timer); };
  }, [range, sort, period]);

  const run = async (f: () => Promise<string>) => {
    setBusy(true);
    setError('');
    setNotice('');
    try { setNotice(await f()); } catch (e) { setError((e as Error).message); }
    setBusy(false);
    reload();
  };
  const sync = () => run(async () => `${(await call<{ added: number }>('sync', { method: 'POST' })).added} new listens synced.`);
  const logout = () => run(async () => {
    await call('logout', { method: 'POST' });
    return 'Logged out. Your saved history stays on this computer.';
  });
  const importFiles = (list: File[]) => run(async () => {
    let added = 0, found = 0;
    const failed: string[] = [];
    for (const [i, f] of list.entries()) {
      setNotice(`Importing file ${i + 1} of ${list.length}...`);
      try {
        const r = await call<{ found: number; added: number }>('import', { method: 'POST', body: f });
        added += r.added;
        found += r.found;
      } catch (e) { failed.push(`${f.name} (${(e as Error).message})`); }
    }
    if (failed.length) setError(`Could not import: ${failed.join(', ')}`);
    return `Imported ${num(added)} new listens (${num(found)} found).`;
  });

  const stats = loaded?.stats;
  const empty = status?.total === 0;
  const hasStats = !!stats && !!status && !empty;
  const hasSongs = hasStats && stats.summary.songs > 0;
  const sections: SectionId[] = [];
  if (hasStats) sections.push('overview');
  if (hasSongs) {
    sections.push('artists', 'songs');
    if (stats.replays.length) sections.push('replay');
    if (stats.albums.length) sections.push('albums');
    sections.push('facts', 'patterns');
    if (stats.discoveries.length) sections.push('discoveries');
  }
  if (hasStats) sections.push('history');
  if (status?.connected) sections.push('spotify');
  const pick = () => files.current?.click();
  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black text-white">
      <Header status={status} busy={busy} onSync={sync} onImport={pick} onLogout={logout} />
      <input ref={files} type="file" accept=".json" multiple hidden onChange={(e) => {
        const list = [...(e.target.files ?? [])];
        e.target.value = '';
        if (list.length) importFiles(list);
      }} />
      <div className="max-w-[1500px] mx-auto px-4 xl:flex xl:gap-8">
      {sections.length > 1 && <Sidebar ids={sections} />}
      <main className="flex-1 min-w-0 max-w-7xl mx-auto py-8 space-y-8">
        {(error || status?.error) && <p role="alert" className="bg-red-950 border border-red-800 rounded-lg p-4">{error || `Spotify sync problem: ${status?.error}`}</p>}
        {notice && <p role="status" className="bg-zinc-900 border border-zinc-700 rounded-lg p-4">{notice}</p>}
        {status && !status.connected && (
          <div className="text-center bg-zinc-900 rounded-lg p-10 space-y-4">
            <h2 className="text-3xl">Connect your Spotify</h2>
            <p className="text-zinc-400">Your data stays in a local database on this computer.</p>
            <a href="/login" className="inline-block bg-green-500 text-black rounded-full px-8 py-3">Connect Spotify</a>
          </div>
        )}
        {status && !status.imported && (
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-6 space-y-2">
            <h3 className="text-xl">Unlock your full history</h3>
            <p className="text-zinc-400">
              Spotify's API only shares about your last 50 listens, so stats grow from today on. To go back in time, request
              "Extended streaming history" on your <a className="text-green-500 underline" href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">Spotify privacy page</a>.
              When the email arrives, unzip the file and import its JSON files here.
            </p>
            <button onClick={pick} disabled={busy} className="text-green-500 underline">Import files</button>
          </div>
        )}
        {status && !empty && <div id="overview" tabIndex={-1} className="scroll-mt-20 xl:scroll-mt-8 outline-none"><TimePeriodSelector selected={period} onChange={setPeriod} /></div>}
        {hasStats && (
          <div className={`space-y-12 ${loaded.period !== period ? 'opacity-60' : ''}`}>
            {stats.coverage.first != null && loaded.range.from < stats.coverage.first && loaded.period.id !== 'all' && (
              <p className="text-center text-sm text-zinc-400">Your data starts on {date(stats.coverage.first)}, so this period is only partly covered.</p>
            )}
            <Summary stats={stats} range={loaded.range} />
            {hasSongs && (
              <>
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  Rank by
                  {(['minutes', 'plays'] as const).map((s) => <button key={s} aria-pressed={sort === s} onClick={() => setSort(s)} className={pill(sort === s)}>{s}</button>)}
                </div>
                <TopArtists artists={stats.artists} />
                <TopSongs songs={stats.songs} />
                <OnReplay replays={stats.replays} />
                <TopAlbums albums={stats.albums} />
                <Facts stats={stats} />
                <Charts stats={stats} />
                <Discoveries stats={stats} />
              </>
            )}
            <History range={range} refresh={refresh} />
          </div>
        )}
        {status?.connected && <SpotifyTop />}
      </main>
      </div>
    </div>
  );
}
