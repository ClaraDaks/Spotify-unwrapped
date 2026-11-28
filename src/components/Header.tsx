import { useEffect, useState } from 'react';
import { LogOut, Music2, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { call, type NowPlaying, type Status } from '../utils/api';
import { time } from '../utils/format';
import { Art } from './Shared';

interface Props { status: Status | null; busy: boolean; onSync: () => void; onImport: () => void; onLogout: () => void }
const btn = 'flex items-center gap-2 rounded-full bg-black/40 hover:bg-black/60 px-4 py-2 text-sm disabled:opacity-50';

export function Header({ status, busy, onSync, onImport, onLogout }: Props) {
  const [now, setNow] = useState<NowPlaying | null>(null);
  const connected = status?.connected ?? false;

  useEffect(() => {
    if (!connected) { setNow(null); return; }
    const load = () => { if (!document.hidden) call<NowPlaying | null>('now').then(setNow, () => setNow(null)); };
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [connected]);

  return (
    <header className="bg-gradient-to-r from-green-600 via-green-500 to-emerald-500 py-12 px-4">
      <div className="max-w-7xl mx-auto flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <Music2 className="w-10 h-10" />
            <h1 className="text-4xl md:text-5xl">Your Music Unwrapped</h1>
            <Sparkles className="w-8 h-8" />
          </div>
          <p className="text-lg opacity-90">{status?.user ? `Hi ${status.user}! ` : ''}Discover your listening stats anytime, any day of the year</p>
          <div className="flex flex-wrap items-center gap-2 mt-5">
            {connected
              ? <button className={btn} onClick={onSync} disabled={busy}><RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />Sync now</button>
              : <a className={btn} href="/login">Connect Spotify</a>}
            <button className={btn} onClick={onImport} disabled={busy}><Upload className="w-4 h-4" />Import history</button>
            {connected && <button className={btn} onClick={onLogout} disabled={busy}><LogOut className="w-4 h-4" />Log out</button>}
            {connected && status?.lastPoll && <span className="text-sm">Synced {time(status.lastPoll)}</span>}
          </div>
        </div>
        {now && (
          <div className="bg-black/60 rounded-lg p-4 flex gap-4 w-full sm:w-80">
            <Art src={now.image} className="w-16 h-16 rounded" />
            <div className="min-w-0 flex-1">
              <p className="text-xs">{now.playing ? 'Now playing' : 'Paused'}</p>
              <p className="truncate font-semibold">{now.title}</p>
              <p className="truncate text-sm">{now.artist}</p>
              <div className="h-1 bg-white/25 rounded mt-2"><div className="h-1 bg-white rounded" style={{ width: `${(100 * now.progress) / (now.duration || 1)}%` }} /></div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
