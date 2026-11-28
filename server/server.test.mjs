import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, songKey } from './db.mjs';
import { parseExport } from './import.mjs';
import { computeStats, history } from './stats.mjs';

const T = new Date(2026, 5, 10, 12).getTime(), MIN = 60_000, DAY = 86_400_000;
const ext = (end, ms = 3 * MIN, name = 'A', artist = 'X', more = {}) => ({ ts: new Date(end).toISOString(), ms_played: ms, master_metadata_track_name: name, master_metadata_album_artist_name: artist, master_metadata_album_album_name: 'Alb', spotify_track_uri: `spotify:track:${name}`, reason_end: 'trackdone', shuffle: false, ip_addr: '1.2.3.4', ...more });
const api = (ts, name = 'A') => ({ source: 'api', ts, at: ts, ms: 3 * MIN, kind: 'track', track: name, artist: 'X', album: 'Alb', track_id: name, key: songKey(name, 'X') });
const stats = (rows, o = {}) => computeStats(rows, { from: 0, to: T + 1e10, now: T + 60 * MIN, ...o });

test('re-importing adds nothing and drops personal fields', () => {
  const db = openDb(':memory:'), rows = parseExport([ext(T)]);
  assert.equal(db.add(rows), 1);
  assert.equal(db.add(rows), 0);
  assert.ok(!JSON.stringify(db.all()).includes('1.2.3.4'));
});

for (const [name, ts] of [['start', T - 3 * MIN], ['end', T]])
  test(`API row stamped at ${name} merges with export, either order`, () => {
    for (const reverse of [false, true]) {
      const db = openDb(':memory:'), steps = [[api(ts)], parseExport([ext(T)])];
      if (reverse) steps.reverse();
      steps.forEach((s) => db.add(s));
      assert.deepEqual(db.all().map((r) => r.source), ['extended']);
    }
  });

test('API plays outside the export are kept', () => {
  const db = openDb(':memory:');
  db.add([api(T + 10 * MIN), api(T, 'B')]);
  db.add(parseExport([ext(T)]));
  assert.equal(db.all().length, 3);
});

test('basic export is replaced by the extended one, either order', () => {
  for (const reverse of [false, true]) {
    const endTime = new Date(T).toISOString().slice(0, 16).replace('T', ' ');
    const steps = [parseExport([{ endTime, artistName: 'X', trackName: 'A', msPlayed: 3 * MIN }]), parseExport([ext(T)])];
    if (reverse) steps.reverse();
    const db = openDb(':memory:');
    steps.forEach((s) => db.add(s));
    assert.deepEqual(db.all().map((r) => r.source), ['extended']);
  }
});

test('wrong files are rejected', () => {
  assert.throws(() => parseExport({}));
  assert.throws(() => parseExport([{ a: 1 }]));
});

test('counts, replay runs, 30s rule, skips', () => {
  const db = openDb(':memory:');
  db.add(parseExport([ext(T), ext(T + 3 * MIN), ext(T + 6 * MIN), ext(T + 6 * MIN + 10_000, 10_000, 'B', 'Y', { reason_end: 'fwdbtn' })]));
  const s = stats(db.all());
  assert.equal(s.summary.plays, 3);
  assert.equal(s.summary.minutes, 9);
  assert.equal(s.replays[0].inARow, 3);
  assert.equal(s.facts.skipPct, 25);
  assert.equal(s.artists[0].name, 'X');
});

test('average only counts days since data began; streak spans days', () => {
  const s = stats(parseExport([ext(T - 2 * DAY, 30 * MIN), ext(T - DAY, 30 * MIN), ext(T, 30 * MIN)]));
  assert.equal(s.summary.avgPerDay, 30);
  assert.equal(s.facts.bestStreak, 3);
  assert.equal(s.facts.newArtists, null);
});

test('comparison needs full coverage of the previous period', () => {
  const rows = parseExport([ext(T - 3 * DAY), ext(T)]), from = T - DAY, prevTo = from;
  assert.equal(stats(rows, { from, prevFrom: T - 2 * DAY, prevTo }).summary.previous.minutes, 0);
  assert.equal(stats(rows, { from, prevFrom: T - 9 * DAY, prevTo }).summary.previous, null);
});

test('empty data and podcasts do not break anything', () => {
  assert.equal(stats([]).summary.minutes, 0);
  const s = stats(parseExport([ext(T, 5 * MIN, null, null, { episode_name: 'E', episode_show_name: 'S' })]));
  assert.equal(s.summary.podcastMinutes, 5);
  assert.equal(s.songs.length, 0);
});

test('history searches and sorts newest first', () => {
  const rows = parseExport([ext(T), ext(T + 9 * MIN, MIN, 'Blue')]);
  assert.equal(history(rows, { from: 0, to: Infinity }).items[0].title, 'Blue');
  assert.equal(history(rows, { from: 0, to: Infinity, q: 'blu' }).total, 1);
});

test('same title by different artists stays separate after storage', () => {
  const db = openDb(':memory:');
  db.add(parseExport([ext(T), ext(T + 9 * MIN, MIN, 'A', 'Y')]));
  assert.equal(stats(db.all()).songs.length, 2);
});
