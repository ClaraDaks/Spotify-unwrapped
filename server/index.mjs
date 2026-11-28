import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.mjs';
import { parseExport } from './import.mjs';
import { computeStats, history } from './stats.mjs';
import { createSpotify, ApiError } from './spotify.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_ACCOUNTS: accounts, SPOTIFY_API: api } = process.env;
if (!clientId) { console.error('Missing SPOTIFY_CLIENT_ID. Copy .env.example to .env and fill it in.'); process.exit(1); }
const port = Number(process.env.PORT ?? 8888);
const origin = `http://127.0.0.1:${port}`;
const db = openDb(process.env.DATA_DIR ?? join(root, 'data'));
const spotify = createSpotify({ db, clientId, redirectUri: `${origin}/callback`, accounts, api });
const dist = join(root, 'dist');
const MAX_BODY = 100 * 1024 * 1024;

function body(req) {
  return new Promise((ok, fail) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) fail(new ApiError(413, 'File too large')); else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    req.on('error', fail);
  });
}

function num(p, k, d) {
  if (!p.has(k)) return d;
  const n = Number(p.get(k));
  if (!Number.isFinite(n)) throw new ApiError(400, `Bad ${k}`);
  return n;
}

const routes = {
  'GET /api/status': () => {
    const all = db.all();
    return { connected: !!db.get('tokens'), user: db.get('user')?.name ?? null, ...spotify.status, total: all.length, imported: all.some((r) => r.source !== 'api') };
  },
  'GET /api/stats': (p) => {
    const s = computeStats(db.all(), {
      from: num(p, 'from', 0), to: num(p, 'to', Date.now()), prevFrom: num(p, 'prevFrom'), prevTo: num(p, 'prevTo'),
      sort: p.get('sort') === 'plays' ? 'plays' : 'minutes', meta: db.meta,
    });
    s.pending = spotify.want([
      ...[s.artists, s.songs, s.albums, s.replays].flatMap((l) => l.slice(0, 30).map((x) => x.trackId)),
      ...s.artists.map((a) => a.id && `artist:${a.id}`),
    ]);
    return s;
  },
  'GET /api/history': (p) => history(db.all(), { from: num(p, 'from', 0), to: num(p, 'to', Date.now()), q: p.get('q') ?? '', offset: num(p, 'offset', 0), meta: db.meta }),
  'GET /api/now': () => spotify.now(),
  'GET /api/top': (p) => {
    const r = p.get('range');
    if (!['short_term', 'medium_term', 'long_term'].includes(r)) throw new ApiError(400, 'Bad range');
    return spotify.top(r);
  },
  'POST /api/sync': async () => ({ added: await spotify.poll() }),
  'POST /api/logout': () => { spotify.logout(); return {}; },
  'POST /api/import': async (_p, req) => {
    const text = await body(req);
    let rows;
    try { rows = parseExport(JSON.parse(text)); } catch (e) { throw new ApiError(400, e instanceof SyntaxError ? 'Not a valid JSON file' : e.message); }
    return { found: rows.length, added: db.add(rows) };
  },
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
let vite = null;

const server = http.createServer(async (req, res) => {
  const json = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
  const redirect = (to) => { res.writeHead(302, { Location: to }); res.end(); };
  try {
    // Spotify only accepts 127.0.0.1, so keep the whole app on that address.
    if (req.headers.host === `localhost:${port}`) return redirect(origin + req.url);
    // Listening history is private: reject other hosts (DNS rebinding) and other sites' POSTs.
    if (req.headers.host !== `127.0.0.1:${port}`) return json(403, { error: 'Forbidden' });
    if (req.method !== 'GET' && req.headers.origin !== origin) return json(403, { error: 'Forbidden' });
    const url = new URL(origin + req.url);
    if (url.pathname === '/login') return redirect(spotify.loginUrl());
    if (url.pathname === '/callback') {
      try {
        if (url.searchParams.get('error')) throw new Error('Spotify login was cancelled');
        await spotify.callback(url.searchParams.get('code'), url.searchParams.get('state'));
        await spotify.poll().catch(() => {});
        return redirect('/');
      } catch (e) { return redirect('/?error=' + encodeURIComponent(e.message)); }
    }
    if (url.pathname.startsWith('/api/')) {
      const h = routes[`${req.method} ${url.pathname}`];
      return h ? json(200, await h(url.searchParams, req)) : json(404, { error: 'Not found' });
    }
    if (vite) return vite.middlewares(req, res);
    let file = resolve(dist, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(dist + sep) || !existsSync(file) || !extname(file)) file = join(dist, 'index.html');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch (e) {
    if (!(e instanceof ApiError)) console.error(e);
    if (!res.headersSent) json(e.status ?? 500, { error: e.message });
  }
});

server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Is the app already running?` : e); process.exit(1); });
if (!process.argv.includes('--prod')) {
  const { createServer } = await import('vite');
  vite = await createServer({ root, server: { middlewareMode: true, hmr: { server }, cors: false, fs: { deny: ['.env', '.env.*', '**/data/**', '**/.git/**'] } }, appType: 'spa' });
}
server.listen(port, '127.0.0.1', () => console.log(`Unwrapped is running at ${origin}`));
const tick = () => spotify.poll().catch((e) => console.error('Sync failed:', e.message));
tick();
setInterval(tick, 5 * 60_000);
