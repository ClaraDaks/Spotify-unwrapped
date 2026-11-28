import { Crown, Play } from 'lucide-react';
import type { Artist } from '../utils/api';
import { duration, plural } from '../utils/format';
import { Art, Section, useMore } from './Shared';

export function TopArtists({ artists }: { artists: Artist[] }) {
  const [shown, more] = useMore(artists, 6);
  return (
    <Section id="artists" icon={Crown} title="Your Top Artists">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {shown.map((a, i) => (
          <div key={a.key} className="bg-zinc-900 rounded-lg p-6 hover:bg-zinc-800 transition-all">
            <div className="flex items-start gap-4">
              <div className="relative flex-shrink-0">
                <Art src={a.image} className="w-24 h-24 rounded-full" />
                <span className="absolute -top-1 -left-1 bg-black/80 rounded-full px-2 py-1 text-xs">#{i + 1}</span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-xl mb-1 truncate">{a.name}</h3>
                {a.genre && <p className="text-green-500 mb-2 truncate">{a.genre}</p>}
                <p className="flex items-center gap-2 text-zinc-400 text-sm"><Play className="w-4 h-4" />{plural(a.plays, 'play')}</p>
                <p className="text-zinc-400 text-sm mt-2">{duration(a.minutes)}</p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <p className="text-sm text-zinc-400 mb-2">Top songs</p>
              <ol className="space-y-1">{a.songs.map((s, n) => <li key={n} className="text-sm text-zinc-300 truncate">{n + 1}. {s}</li>)}</ol>
            </div>
          </div>
        ))}
      </div>
      {more}
    </Section>
  );
}
