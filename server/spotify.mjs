import { createHash, randomBytes } from 'node:crypto';
import { songKey } from './db.mjs';

const SCOPES = 'user-read-recently-played user-top-read user-read-currently-playing';
const image = (imgs) => (imgs?.length ? (imgs.find((i) => i.width && i.width <= 320) ?? imgs[0]).url : null);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }

export function createSpotify({ db, clientId, redirectUri, accounts = 'https://accounts.spotify.com', api = 'https://api.spotify.com/v1' }) {
  const pending = new Map();
  let refreshing = null, blockedUntil = 0;
  const status = { lastPoll: null, error: null };

  // Authorization code + PKCE: no client secret involved.
  async function token(body) {
    const r = await fetch(`${accounts}/api/token`, { method: 'POST', body: new URLSearchParams({ client_id: clientId, ...body }), signal: AbortSignal.timeout(15_000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new ApiError(502, j.error_description ?? `Spotify login failed (${r.status})`), { code: j.error });
    return { access: j.access_token, refresh: j.refresh_token ?? body.refresh_token, expires: Date.now() + (j.expires_in - 60) * 1000 };
  }

  async function accessToken() {
    const t = db.get('tokens');
    if (!t) throw new ApiError(401, 'Not connected to Spotify');
    if (t.expires > Date.now()) return t.access;
    refreshing ??= token({ grant_type: 'refresh_token', refresh_token: t.refresh })
      .then((n) => { if (db.get('tokens')) db.set('tokens', n); return n.access; })
      .catch((e) => {
        if (e.code === 'invalid_grant') { db.set('tokens', null); throw new ApiError(401, 'Spotify login expired. Please reconnect.'); }
        throw e;
      })
      .finally(() => { refreshing = null; });
    return refreshing;
  }

  async function get(path, access) {
    if (Date.now() < blockedUntil) throw new ApiError(429, `Spotify rate limit, retrying after ${new Date(blockedUntil).toLocaleTimeString()}`);
    const r = await fetch(api + path, { headers: { Authorization: `Bearer ${access ?? await accessToken()}` }, signal: AbortSignal.timeout(15_000) });
    if (r.status === 204) return null;
    if (r.status === 429) {
      blockedUntil = Date.now() + (Number(r.headers.get('retry-after')) || 30) * 1000;
      throw new ApiError(429, 'Spotify rate limit reached');
    }
    if (!r.ok) {
      const text = await r.text();
      let message = text.slice(0, 200);
      try { message = JSON.parse(text).error.message ?? message; } catch { /* plain text */ }
      throw new ApiError(r.status, message);
    }
    return r.json();
  }

  const saveTrack = (t) => t?.id && db.setMeta(t.id, { image: image(t.album?.images), artists: t.artists.map((a) => ({ id: a.id, name: a.name })) });
  const saveArtist = (a) => db.setMeta(`artist:${a.id}`, { image: image(a.images), genres: a.genres ?? [] });

  async function poll() {
    if (!db.get('tokens')) return 0;
    try {
      const j = await get('/me/player/recently-played?limit=50');
      const rows = [];
      for (const { track: t, played_at } of j?.items ?? []) {
        if (!t?.name || !t.artists?.length) continue;
        saveTrack(t);
        const ts = Date.parse(played_at), artist = t.artists[0].name;
        // The API does not say how long you listened, so the full track length is an estimate.
        rows.push({ source: 'api', ts, at: ts, ms: t.duration_ms, kind: 'track', track: t.name, artist, album: t.album?.name, track_id: t.id, key: songKey(t.name, artist) });
      }
      const n = db.add(rows);
      Object.assign(status, { lastPoll: Date.now(), error: null });
      return n;
    } catch (e) {
      status.error = e.message;
      throw e;
    }
  }

  // Artwork and genres must be fetched one by one (Spotify removed the batch endpoints),
  // so only what is on screen is queued, and slowly.
  const queue = new Set(), failed = new Set();
  let working = false;
  async function work() {
    if (working) return;
    working = true;
    try {
      for (const id of queue) {
        if (!db.get('tokens') || Date.now() < blockedUntil) break;
        try {
          if (id.startsWith('artist:')) saveArtist({ ...(await get(`/artists/${id.slice(7)}`)), id: id.slice(7) });
          else saveTrack({ ...(await get(`/tracks/${id}`)), id });
        } catch (e) {
          if (e.status === 429 || e.status === 401) break;
          failed.add(id);
        }
        queue.delete(id);
        await sleep(250);
      }
    } finally { working = false; }
  }
  function want(ids) {
    for (const id of ids) if (id && queue.size < 300 && !failed.has(id) && !db.meta(id)) queue.add(id);
    if (!db.get('tokens') || Date.now() < blockedUntil) return 0;
    void work();
    return queue.size;
  }

  const pub = (t) => ({ id: t.id, title: t.name, artist: t.artists.map((a) => a.name).join(', '), image: image(t.album?.images) });
  const topCache = new Map();
  return {
    status, poll, want,
    loginUrl() {
      const state = randomBytes(16).toString('hex'), verifier = randomBytes(48).toString('base64url');
      for (const [k, v] of pending) if (Date.now() - v.at > 600_000) pending.delete(k);
      pending.set(state, { verifier, at: Date.now() });
      return `${accounts}/authorize?` + new URLSearchParams({
        client_id: clientId, response_type: 'code', redirect_uri: redirectUri, scope: SCOPES, state,
        code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      });
    },
    async callback(code, state) {
      const p = pending.get(state);
      pending.delete(state);
      if (!p || !code) throw new ApiError(400, 'Login expired, please try again');
      const t = await token({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: p.verifier });
      const me = await get('/me', t.access);
      const known = db.get('user');
      if (known && known.id !== me.id) throw new ApiError(403, `This database belongs to ${known.name}. Log in with that account, or move the data folder away first.`);
      db.set('user', { id: me.id, name: me.display_name ?? me.id });
      db.set('tokens', t);
      topCache.clear();
    },
    logout: () => db.set('tokens', null),
    async now() {
      const j = await get('/me/player/currently-playing');
      return j?.item?.artists ? { ...pub(j.item), playing: j.is_playing, progress: j.progress_ms, duration: j.item.duration_ms } : null;
    },
    async top(range) {
      const hit = topCache.get(range);
      if (hit && Date.now() - hit.at < 3_600_000) return hit.v;
      const [a, t] = await Promise.all(['artists', 'tracks'].map((x) => get(`/me/top/${x}?time_range=${range}&limit=50`)));
      a.items.forEach(saveArtist);
      t.items.forEach(saveTrack);
      const v = { artists: a.items.map((x) => ({ id: x.id, title: x.name, image: image(x.images) })), songs: t.items.map(pub) };
      topCache.set(range, { at: Date.now(), v });
      return v;
    },
  };
}
