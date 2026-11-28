// A listen counts as a "play" from 30s, like Spotify. Minutes count everything.
const PLAY_MS = 30_000;
const SESSION_GAP = 20 * 60_000;
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
const minutes = (ms) => Math.round(ms / 60_000);
// Rounded so that 23h/25h daylight-saving days still count as one.
const dayDiff = (a, b) => Math.round((midnight(b) - midnight(a)) / 86_400_000);

function group(rows, keyOf) {
  const m = new Map();
  for (const r of rows) {
    const k = keyOf(r);
    if (k == null) continue;
    let g = m.get(k);
    if (!g) m.set(k, (g = { key: k, ms: 0, plays: 0, rows: [] }));
    g.ms += r.ms;
    if (r.ms >= PLAY_MS) g.plays++;
    g.rows.push(r);
  }
  return [...m.values()];
}

const artistKey = (r) => r.artist.toLowerCase();
const albumKey = (r) => (r.album ? `${r.album}\u001f${r.artist}`.toLowerCase() : null);
const idOf = (g) => g.rows.findLast((r) => r.track_id)?.track_id ?? null;

function totals(rows) {
  const music = rows.filter((r) => r.kind === 'track');
  return { minutes: minutes(music.reduce((s, r) => s + r.ms, 0)), plays: music.filter((r) => r.ms >= PLAY_MS).length };
}

function trend(rows, start, end) {
  const days = dayDiff(start, end);
  const unit = days < 1 ? 'hour' : days <= 92 ? 'day' : days <= 1100 ? 'month' : 'year';
  const label = {
    hour: (d) => `${pad(d.getHours())}:00`,
    day: (d) => dayKey(d),
    month: (d) => dayKey(d).slice(0, 7),
    year: (d) => String(d.getFullYear()),
  }[unit];
  const sums = new Map();
  const c = new Date(midnight(start));
  if (unit === 'month' || unit === 'year') c.setDate(1);
  if (unit === 'year') c.setMonth(0);
  while (c.getTime() <= end) {
    sums.set(label(c), 0);
    if (unit === 'hour') c.setTime(c.getTime() + 3_600_000);
    else if (unit === 'day') c.setDate(c.getDate() + 1);
    else if (unit === 'month') c.setMonth(c.getMonth() + 1);
    else c.setFullYear(c.getFullYear() + 1);
  }
  for (const r of rows) { const k = label(new Date(r.at)); sums.set(k, (sums.get(k) ?? 0) + r.ms); }
  return { unit, points: [...sums].map(([date, ms]) => ({ date, minutes: minutes(ms) })) };
}

export function computeStats(all, { from, to, prevFrom, prevTo, sort = 'minutes', now = Date.now(), meta = () => null }) {
  to = Math.min(to, now + 1);
  const inRange = all.filter((r) => r.at >= from && r.at < to);
  const music = inRange.filter((r) => r.kind === 'track');
  const first = all[0]?.at ?? null;
  const start = first == null ? midnight(Math.max(from, to - 1)) : Math.max(from, first);
  const end = Math.max(start, to - 1);
  const t = totals(inRange);
  const days = dayDiff(start, end) + 1;
  const by = (a, b) => (sort === 'plays' ? b.plays - a.plays || b.ms - a.ms : b.ms - a.ms || b.plays - a.plays);

  const firstArtist = new Map(), firstSong = new Map();
  for (const r of all) if (r.kind === 'track') {
    if (!firstArtist.has(artistKey(r))) firstArtist.set(artistKey(r), r.at);
    if (!firstSong.has(r.key)) firstSong.set(r.key, r.at);
  }
  // Everything looks new at the very start of the data, so discoveries need earlier history.
  const canDiscover = first != null && first < from;

  const artists = group(music, artistKey).sort(by);
  const songs = group(music, (r) => r.key).sort(by);
  const albums = group(music, albumKey).sort(by);

  const songOut = (g) => {
    const last = g.rows.at(-1), id = idOf(g);
    return { key: g.key, trackId: id, title: last.track, artist: last.artist, album: last.album, image: meta(id)?.image ?? null, plays: g.plays, minutes: minutes(g.ms) };
  };
  const metas = new Map();
  const metaOf = (g) => {
    if (!metas.has(g)) {
      let found = null;
      for (const r of g.rows.slice(-40)) {
        const hit = meta(r.track_id)?.artists?.find((a) => a.name.toLowerCase() === g.key);
        if (hit) { found = { ...meta(`artist:${hit.id}`), id: hit.id }; break; }
      }
      metas.set(g, found);
    }
    return metas.get(g);
  };

  // Runs of one song played back to back. Any other song in between breaks the run.
  const bestRun = new Map();
  let run = null;
  for (const r of music) {
    if (run && run.key === r.key && r.at - run.end < SESSION_GAP) {
      if (r.ms >= PLAY_MS) run.n++;
    } else run = { key: r.key, n: r.ms >= PLAY_MS ? 1 : 0 };
    run.end = r.at + r.ms;
    bestRun.set(r.key, Math.max(bestRun.get(r.key) ?? 0, run.n));
  }
  const replays = songs.map((g) => {
    const day = group(g.rows, (r) => dayKey(r.at)).sort((a, b) => b.plays - a.plays)[0];
    return { g, inARow: bestRun.get(g.key) ?? 0, bestDay: day.key, bestDayPlays: day.plays };
  }).filter((r) => r.inARow >= 2 || r.bestDayPlays >= 3)
    .sort((a, b) => b.inARow - a.inARow || b.bestDayPlays - a.bestDayPlays).slice(0, 20)
    .map(({ g, ...r }) => ({ ...songOut(g), ...r }));

  const perDay = group(music, (r) => dayKey(r.at)).sort((a, b) => a.key.localeCompare(b.key));
  let streak = 0, bestStreak = 0, prevDay = null;
  for (const d of perDay) {
    const noon = new Date(`${d.key}T12:00`).getTime();
    streak = prevDay != null && dayDiff(prevDay, noon) === 1 ? streak + 1 : 1;
    bestStreak = Math.max(bestStreak, streak);
    prevDay = noon;
  }
  const topDay = [...perDay].sort((a, b) => b.ms - a.ms)[0];

  let session = null, longest = null, sessions = 0;
  for (const r of music) {
    if (!session || r.at - session.end > SESSION_GAP) { session = { at: r.at, ms: 0, end: 0 }; sessions++; }
    session.ms += r.ms;
    session.end = Math.max(session.end, r.at + r.ms);
    if (!longest || session.ms > longest.ms) longest = { at: session.at, ms: session.ms };
  }

  const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of music) { const d = new Date(r.at); heat[(d.getDay() + 6) % 7][d.getHours()] += r.ms; }
  const hours = Array.from({ length: 24 }, (_, h) => heat.reduce((s, d) => s + d[h], 0));
  const weekdays = heat.map((d) => d.reduce((s, x) => s + x, 0));
  const peak = (a) => (music.length ? a.indexOf(Math.max(...a)) : null);

  const ext = music.filter((r) => r.source === 'extended');
  const pct = (rows, f) => (rows.length ? Math.round((100 * rows.filter(f).length) / rows.length) : null);
  const musicMs = music.reduce((s, r) => s + r.ms, 0);
  const share = (ms) => (musicMs ? Math.round((100 * ms) / musicMs) : 0);

  const genreMs = new Map();
  let genreKnown = 0;
  for (const g of artists.slice(0, 50)) {
    const list = metaOf(g)?.genres ?? [];
    if (list.length) genreKnown += g.ms;
    for (const x of list) genreMs.set(x, (genreMs.get(x) ?? 0) + g.ms / list.length);
  }

  const discovered = canDiscover ? artists.filter((g) => firstArtist.get(g.key) >= from) : [];
  let previous = null;
  if (prevFrom != null && prevTo != null && first != null && first <= prevFrom)
    previous = totals(all.filter((r) => r.at >= prevFrom && r.at < prevTo));

  return {
    coverage: { first, last: all.at(-1)?.at ?? null },
    summary: {
      ...t, previous, days, avgPerDay: Math.round(t.minutes / days), activeDays: perDay.length,
      songs: songs.length, artists: artists.length, albums: albums.length,
      podcastMinutes: minutes(inRange.filter((r) => r.kind === 'episode').reduce((s, r) => s + r.ms, 0)),
      estimatedPct: pct(music, (r) => r.source === 'api') ?? 0,
    },
    facts: {
      topDay: topDay ? { date: topDay.key, minutes: minutes(topDay.ms) } : null,
      longestSession: longest ? { at: longest.at, minutes: minutes(longest.ms) } : null,
      sessions, avgSession: sessions ? Math.round(t.minutes / sessions) : 0, bestStreak,
      peakHour: peak(hours), peakWeekday: peak(weekdays),
      nightPct: share(hours.slice(0, 6).reduce((a, b) => a + b, 0)),
      topArtistPct: share(artists.reduce((m, a) => Math.max(m, a.ms), 0)),
      newSongs: canDiscover ? songs.filter((g) => firstSong.get(g.key) >= from).length : null,
      newArtists: canDiscover ? discovered.length : null,
      skipPct: pct(ext, (r) => r.skipped), shufflePct: pct(ext, (r) => r.shuffle), offlinePct: pct(ext, (r) => r.offline),
    },
    artists: artists.slice(0, 50).map((g) => {
      const m = metaOf(g);
      return {
        key: g.key, id: m?.id ?? null, trackId: idOf(g), name: g.rows.at(-1).artist, image: m?.image ?? null, genre: m?.genres?.[0] ?? null,
        plays: g.plays, minutes: minutes(g.ms), songs: group(g.rows, (r) => r.key).sort(by).slice(0, 3).map((s) => s.rows[0].track),
      };
    }),
    songs: songs.slice(0, 50).map(songOut),
    albums: albums.slice(0, 50).map((g) => {
      const id = idOf(g);
      return { key: g.key, trackId: id, title: g.rows[0].album, artist: g.rows[0].artist, image: meta(id)?.image ?? null, plays: g.plays, minutes: minutes(g.ms) };
    }),
    replays,
    discoveries: discovered.slice(0, 12).map((g) => ({ name: g.rows[0].artist, plays: g.plays, minutes: minutes(g.ms), firstAt: firstArtist.get(g.key) })),
    heat: heat.map((d) => d.map(minutes)),
    hours: hours.map((ms, hour) => ({ hour, minutes: minutes(ms) })),
    weekdays: weekdays.map((ms, day) => ({ day, minutes: minutes(ms) })),
    trend: trend(music, start, end),
    genres: [...genreMs].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, ms]) => ({ name, minutes: minutes(ms) })),
    genreCoverage: share(genreKnown),
    platforms: group(ext, (r) => r.platform).sort((a, b) => b.ms - a.ms).map((g) => ({ name: g.key, minutes: minutes(g.ms) })),
  };
}

export function history(all, { from, to, q = '', offset = 0, limit = 50, meta = () => null }) {
  const s = q.toLowerCase();
  const rows = all.filter((r) => r.at >= from && r.at < to && (!s || `${r.track} ${r.artist} ${r.album ?? ''}`.toLowerCase().includes(s))).reverse();
  return {
    total: rows.length,
    items: rows.slice(offset, offset + limit).map((r) => ({
      id: r.id, at: r.at, title: r.track, artist: r.artist, kind: r.kind,
      seconds: Math.round(r.ms / 1000), estimated: r.source === 'api', skipped: !!r.skipped, image: meta(r.track_id)?.image ?? null,
    })),
  };
}
