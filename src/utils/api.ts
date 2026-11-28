export interface Status { connected: boolean; user: string | null; lastPoll: number | null; error: string | null; total: number; imported: boolean }
export interface Artist { key: string; name: string; image: string | null; genre: string | null; plays: number; minutes: number; songs: string[] }
export interface Song { key: string; title: string; artist: string; album: string | null; image: string | null; plays: number; minutes: number }
export interface Album { key: string; title: string; artist: string; image: string | null; plays: number; minutes: number }
export interface Replay extends Song { inARow: number; bestDay: string; bestDayPlays: number }
export interface Discovery { name: string; plays: number; minutes: number; firstAt: number }
export interface Named { name: string; minutes: number }
export interface Stats {
  coverage: { first: number | null; last: number | null };
  summary: {
    minutes: number; plays: number; previous: { minutes: number; plays: number } | null; days: number; avgPerDay: number;
    activeDays: number; songs: number; artists: number; albums: number; podcastMinutes: number; estimatedPct: number;
  };
  facts: {
    topDay: { date: string; minutes: number } | null; longestSession: { at: number; minutes: number } | null;
    sessions: number; avgSession: number; bestStreak: number; peakHour: number | null; peakWeekday: number | null;
    nightPct: number; topArtistPct: number; newSongs: number | null; newArtists: number | null;
    skipPct: number | null; shufflePct: number | null; offlinePct: number | null;
  };
  artists: Artist[]; songs: Song[]; albums: Album[]; replays: Replay[]; discoveries: Discovery[];
  heat: number[][]; hours: { hour: number; minutes: number }[]; weekdays: { day: number; minutes: number }[];
  trend: { unit: 'hour' | 'day' | 'month' | 'year'; points: { date: string; minutes: number }[] };
  genres: Named[]; genreCoverage: number; platforms: Named[]; pending: number;
}
export interface HistoryItem { id: number; at: number; title: string; artist: string; kind: string; seconds: number; estimated: boolean; skipped: boolean; image: string | null }
export interface TopItem { id: string; title: string; artist?: string; image: string | null }
export interface NowPlaying extends TopItem { playing: boolean; progress: number; duration: number }

export async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, init);
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new Error('The app server is not running. Start it with npm run dev.');
  }
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Something went wrong');
  return json as T;
}
