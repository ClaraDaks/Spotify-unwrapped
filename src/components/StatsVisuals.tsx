import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock, Compass, Headphones, Lightbulb, Timer, Users, Zap } from 'lucide-react';
import type { Named, Stats } from '../utils/api';
import type { Range } from '../utils/periods';
import { DAYS, date, dayLabel, duration, hour, num, plural, tick, time } from '../utils/format';
import { Section } from './Shared';

const GREEN = '#16a34a';
const axis = { stroke: '#a1a1aa', tickLine: false, axisLine: false, fontSize: 12 } as const;
const tip = {
  contentStyle: { backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 },
  labelStyle: { color: '#fff' }, itemStyle: { color: '#d4d4d8' }, cursor: { fill: '#27272a', stroke: '#52525b' },
};
const fmt = (v: unknown): [string, string] => [duration(Number(v)), 'Listened'];

export function Summary({ stats, range }: { stats: Stats; range: Range }) {
  const s = stats.summary;
  const delta = s.previous && s.previous.minutes > 0 ? Math.round((100 * (s.minutes - s.previous.minutes)) / s.previous.minutes) : null;
  const cards = [
    { icon: Clock, title: 'Listening time', value: duration(s.minutes), sub: delta != null ? `${delta >= 0 ? '+' : ''}${delta}% vs ${range.prevLabel}` : `${num(s.minutes)} minutes`, color: 'from-green-700 to-green-800' },
    { icon: Timer, title: 'Average per day', value: duration(s.avgPerDay), sub: `over ${plural(s.days, 'day')}, ${num(s.activeDays)} with music`, color: 'from-blue-600 to-blue-700' },
    { icon: Headphones, title: 'Plays', value: num(s.plays), sub: plural(s.songs, 'different song'), color: 'from-purple-600 to-purple-700' },
    { icon: Users, title: 'Artists', value: num(s.artists), sub: plural(s.albums, 'album'), color: 'from-pink-600 to-pink-700' },
  ];
  return (
    <Section icon={Zap} title={range.label}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ icon: Icon, ...c }) => (
          <div key={c.title} className={`bg-gradient-to-br ${c.color} rounded-lg p-6`}>
            <div className="flex items-center gap-3 mb-2"><Icon className="w-6 h-6" /><h3 className="text-lg">{c.title}</h3></div>
            <p className="text-4xl">{c.value}</p>
            <p className="text-sm mt-2">{c.sub}</p>
          </div>
        ))}
      </div>
      {s.estimatedPct > 0 && (
        <p className="text-sm text-zinc-400 mt-3">
          {s.estimatedPct}% of these listens come from live sync, where Spotify doesn't say how long you listened. They count as the full song length.
        </p>
      )}
    </Section>
  );
}

export function Facts({ stats }: { stats: Stats }) {
  const f = stats.facts, s = stats.summary;
  const items: [string, string, string?][] = [];
  if (f.topDay) items.push(['Biggest day', duration(f.topDay.minutes), dayLabel(f.topDay.date)]);
  if (f.longestSession) items.push(['Longest session', duration(f.longestSession.minutes), `${date(f.longestSession.at)}, ${time(f.longestSession.at)}`]);
  items.push(['Sessions', num(f.sessions), `${duration(f.avgSession)} on average`]);
  items.push(['Longest streak', plural(f.bestStreak, 'day'), 'in a row with music']);
  if (f.peakHour != null) items.push(['Peak hour', hour(f.peakHour)]);
  if (f.peakWeekday != null && s.days >= 7) items.push(['Peak weekday', DAYS[f.peakWeekday]]);
  items.push(['Late night', `${f.nightPct}%`, 'between midnight and 6 AM']);
  items.push(['Top artist share', `${f.topArtistPct}%`, 'of your listening time']);
  if (f.newArtists != null) items.push(['New artists', num(f.newArtists), 'first time in your history']);
  if (f.newSongs != null) items.push(['New songs', num(f.newSongs), 'first time in your history']);
  if (f.skipPct != null) items.push(['Skipped', `${f.skipPct}%`, 'of imported listens']);
  if (f.shufflePct != null) items.push(['On shuffle', `${f.shufflePct}%`, 'of imported listens']);
  if (f.offlinePct != null) items.push(['Offline', `${f.offlinePct}%`, 'of imported listens']);
  if (s.podcastMinutes > 0) items.push(['Podcasts', duration(s.podcastMinutes), 'not counted above']);
  return (
    <Section id="facts" icon={Lightbulb} title="Nice to Know">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {items.map(([k, v, sub]) => (
          <div key={k} className="bg-zinc-900 rounded-lg p-4">
            <p className="text-sm text-zinc-400">{k}</p>
            <p className="text-2xl mt-1">{v}</p>
            {sub && <p className="text-xs text-zinc-400 mt-1">{sub}</p>}
          </div>
        ))}
      </div>
    </Section>
  );
}

function Card({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return <div className={`bg-zinc-900 rounded-lg p-6 min-w-0 ${wide ? 'lg:col-span-2' : ''}`}><h3 className="text-xl mb-4">{title}</h3>{children}</div>;
}

function Bars({ items }: { items: Named[] }) {
  const max = Math.max(1, ...items.map((i) => i.minutes));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.name}>
          <div className="flex justify-between gap-4 text-sm mb-1"><span className="truncate">{i.name}</span><span className="text-zinc-400 flex-shrink-0">{duration(i.minutes)}</span></div>
          <div className="h-2" style={{ width: `${(100 * i.minutes) / max}%`, background: GREEN, borderRadius: '0 4px 4px 0' }} />
        </li>
      ))}
    </ul>
  );
}

function Heatmap({ heat }: { heat: number[][] }) {
  const max = Math.max(1, ...heat.flat());
  return (
    <div className="overflow-x-auto">
      <div className="grid gap-[2px] min-w-[640px]" style={{ gridTemplateColumns: '3rem repeat(24, minmax(0, 1fr))' }}>
        {heat.map((row, d) => [
          <span key={`d${d}`} className="text-xs text-zinc-400 self-center">{DAYS[d].slice(0, 3)}</span>,
          ...row.map((m, h) => (
            <div key={`${d}-${h}`} title={`${DAYS[d]} ${hour(h)}: ${duration(m)}`} className="h-6 rounded-sm" style={{ background: m ? `rgba(34,197,94,${0.15 + (0.85 * m) / max})` : '#27272a' }} />
          )),
        ])}
        <span />
        {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-xs text-zinc-400 whitespace-nowrap">{h % 4 === 0 ? hour(h) : ''}</span>)}
      </div>
      <p className="text-xs text-zinc-400 mt-3">Brighter means more listening, up to {duration(max)} in one slot.</p>
    </div>
  );
}

export function Charts({ stats }: { stats: Stats }) {
  const { unit, points } = stats.trend;
  const grid = <CartesianGrid vertical={false} stroke="#27272a" />;
  return (
    <Section id="patterns" icon={Zap} title="Your Listening Patterns">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {points.length > 1 && (
          <Card title={`Minutes per ${unit}`} wide>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={points}>
                {grid}
                <XAxis dataKey="date" {...axis} tickFormatter={tick} minTickGap={30} />
                <YAxis {...axis} width={55} />
                <Tooltip {...tip} formatter={fmt} labelFormatter={(l) => tick(String(l))} />
                <Line type="linear" dataKey="minutes" stroke={GREEN} strokeWidth={2} dot={points.length <= 31 ? { r: 4, fill: GREEN, stroke: '#18181b', strokeWidth: 2 } : false} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        )}
        <Card title="Minutes by hour of day">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.hours}>
              {grid}
              <XAxis dataKey="hour" {...axis} tickFormatter={hour} minTickGap={16} />
              <YAxis {...axis} width={55} />
              <Tooltip {...tip} formatter={fmt} labelFormatter={(h) => hour(Number(h))} />
              <Bar dataKey="minutes" fill={GREEN} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Minutes by day of week">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.weekdays}>
              {grid}
              <XAxis dataKey="day" {...axis} interval={0} tickFormatter={(d) => DAYS[d].slice(0, 3)} />
              <YAxis {...axis} width={55} />
              <Tooltip {...tip} formatter={fmt} labelFormatter={(d) => DAYS[Number(d)]} />
              <Bar dataKey="minutes" fill={GREEN} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="When you listen" wide><Heatmap heat={stats.heat} /></Card>
        {stats.genres.length > 0 && (
          <Card title="Genres">
            <Bars items={stats.genres} />
            <p className="text-xs text-zinc-400 mt-4">Based on your top artists with a known genre ({stats.genreCoverage}% of listening time).</p>
          </Card>
        )}
        {stats.platforms.length > 0 && (
          <Card title="Devices">
            <Bars items={stats.platforms} />
            <p className="text-xs text-zinc-400 mt-4">From imported history only.</p>
          </Card>
        )}
      </div>
    </Section>
  );
}

export function Discoveries({ stats }: { stats: Stats }) {
  if (!stats.discoveries.length) return null;
  return (
    <Section id="discoveries" icon={Compass} title="New Discoveries" note="Artists you heard for the first time">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.discoveries.map((d) => (
          <div key={d.name} className="bg-zinc-900 rounded-lg p-4">
            <p className="truncate">{d.name}</p>
            <p className="text-sm text-zinc-400">{plural(d.plays, 'play')} · {duration(d.minutes)}</p>
            <p className="text-xs text-zinc-400">since {date(d.firstAt)}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
