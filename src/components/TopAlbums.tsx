import { Disc3 } from 'lucide-react';
import type { Album } from '../utils/api';
import { duration, plural } from '../utils/format';
import { Art, Section, useMore } from './Shared';

export function TopAlbums({ albums }: { albums: Album[] }) {
  const [shown, more] = useMore(albums, 10);
  if (!albums.length) return null;
  return (
    <Section id="albums" icon={Disc3} title="Your Top Albums">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {shown.map((a, i) => (
          <div key={a.key} className="bg-zinc-900 rounded-lg p-4 hover:bg-zinc-800 transition-all min-w-0">
            <div className="relative mb-3">
              <Art src={a.image} className="w-full aspect-square rounded" />
              <span className="absolute top-2 right-2 bg-black/70 rounded-full px-2 py-1 text-xs">#{i + 1}</span>
            </div>
            <h3 className="truncate mb-1">{a.title}</h3>
            <p className="text-sm text-zinc-400 truncate mb-2">{a.artist}</p>
            <p className="text-xs text-zinc-400">{plural(a.plays, 'play')} · {duration(a.minutes)}</p>
          </div>
        ))}
      </div>
      {more}
    </Section>
  );
}
