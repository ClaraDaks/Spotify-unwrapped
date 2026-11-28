import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const RANK = { api: 0, basic: 1, extended: 2 };
const SLACK = { api: 30_000, basic: 61_000, extended: 5_000 };
const COLS = ['source', 'ts', 'at', 'ms', 'kind', 'track', 'artist', 'album', 'track_id', 'skipped', 'shuffle', 'offline', 'platform', 'key'];

export const songKey = (track, artist) => `${track}\u001f${artist}`.toLowerCase();

// The same listen can arrive from several sources. The API's played_at may fall
// anywhere in the listen, so an export row covers [start, end] plus some slack.
function sameListen(a, b) {
  if (a.key !== b.key && !(a.track_id && a.track_id === b.track_id)) return false;
  const slack = Math.max(SLACK[a.source], SLACK[b.source]);
  const [hi, lo] = RANK[a.source] > RANK[b.source] ? [a, b] : [b, a];
  const start = lo.source === 'api' ? hi.ts - hi.ms : hi.ts;
  return lo.ts >= start - slack && lo.ts <= hi.ts + slack;
}

export function openDb(dir) {
  if (dir !== ':memory:') mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(dir === ':memory:' ? dir : join(dir, 'unwrapped.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS plays (
      id INTEGER PRIMARY KEY, source TEXT, ts INTEGER, at INTEGER, ms INTEGER, kind TEXT,
      track TEXT, artist TEXT, album TEXT, track_id TEXT,
      skipped INTEGER, shuffle INTEGER, offline INTEGER, platform TEXT, key TEXT,
      UNIQUE (source, ts, key, ms));
    CREATE INDEX IF NOT EXISTS plays_ts ON plays (ts);
    CREATE TABLE IF NOT EXISTS meta (id TEXT PRIMARY KEY, json TEXT);
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);`);

  const insert = db.prepare(`INSERT OR IGNORE INTO plays (${COLS}) VALUES (${COLS.map(() => '?')})`);
  const near = db.prepare('SELECT id, source, ts, ms, key, track_id FROM plays WHERE ts BETWEEN ? AND ?');
  const del = db.prepare('DELETE FROM plays WHERE id = ?');
  const getKv = db.prepare('SELECT v FROM kv WHERE k = ?');
  const setKv = db.prepare('INSERT OR REPLACE INTO kv VALUES (?, ?)');
  const getMeta = db.prepare('SELECT json FROM meta WHERE id = ?');
  const putMeta = db.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)');
  let cache = null;

  function add(rows) {
    let added = 0;
    db.exec('BEGIN');
    try {
      for (const r of rows) {
        const others = near.all(r.ts - r.ms - 61_000, r.ts + (r.source === 'api' ? 3 * 3600_000 : 61_000))
          .filter((o) => o.source !== r.source && sameListen(o, r));
        if (others.some((o) => RANK[o.source] > RANK[r.source])) continue;
        for (const o of others) del.run(o.id);
        added += Number(insert.run(...COLS.map((c) => r[c] ?? null)).changes);
      }
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    cache = null;
    return added;
  }

  return {
    add,
    all: () => (cache ??= db.prepare('SELECT * FROM plays ORDER BY at, id').all()),
    get: (k) => { const r = getKv.get(k); return r ? JSON.parse(r.v) : null; },
    set: (k, v) => setKv.run(k, JSON.stringify(v)),
    meta: (id) => { const r = id && getMeta.get(id); return r ? JSON.parse(r.json) : null; },
    setMeta: (id, m) => putMeta.run(id, JSON.stringify(m)),
  };
}
