import { Music, Repeat } from 'lucide-react';
import type { Replay, Song } from '../utils/api';
import { dayLabel, duration, plural } from '../utils/format';
import { Art, Section, useMore } from './Shared';

function Row({ i, song, main, sub }: { i: number; song: Song; main: string; sub: string }) {
  return (
    <li className="flex items-center gap-4 p-3 rounded-lg hover:bg-zinc-800 transition-all group">
      <span className="text-2xl text-zinc-400 group-hover:text-green-500 w-8 flex-shrink-0">{i + 1}</span>
      <Art src={song.image} className="w-14 h-14 rounded" />
      <div className="flex-1 min-w-0">
        <h3 className="truncate">{song.title}</h3>
        <p className="text-sm text-zinc-400 truncate">{song.artist}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm text-green-500">{main}</p>
        <p className="text-xs text-zinc-400">{sub}</p>
      </div>
    </li>
  );
}

const list = 'bg-zinc-900 rounded-lg p-3 sm:p-6 space-y-2';

export function TopSongs({ songs }: { songs: Song[] }) {
  const [shown, more] = useMore(songs, 10);
  return (
    <Section id="songs" icon={Music} title="Your Top Songs">
      <ol className={list}>{shown.map((s, i) => <Row key={s.key} i={i} song={s} main={plural(s.plays, 'play')} sub={duration(s.minutes)} />)}</ol>
      {more}
    </Section>
  );
}

export function OnReplay({ replays }: { replays: Replay[] }) {
  const [shown, more] = useMore(replays, 5);
  if (!replays.length) return null;
  return (
    <Section id="replay" icon={Repeat} title="On Replay" note="Songs you looped back to back, or kept coming back to in one day">
      <ol className={list}>
        {shown.map((s, i) => (
          <Row key={s.key} i={i} song={s} main={s.inARow >= 2 ? `${s.inARow}x in a row` : `${s.bestDayPlays}x in one day`} sub={`${s.bestDayPlays}x on ${dayLabel(s.bestDay)}`} />
        ))}
      </ol>
      {more}
    </Section>
  );
}
