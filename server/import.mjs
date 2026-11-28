import { songKey } from './db.mjs';

const bit = (v) => (v == null ? null : v ? 1 : 0);

function platform(p) {
  const s = (p ?? '').toLowerCase();
  if (!s) return null;
  if (/cast|tv|speaker|sonos|alexa|partner|playstation|xbox/.test(s)) return 'Speaker / TV / console';
  if (/ios|iphone|ipad/.test(s)) return 'iPhone / iPad';
  if (/android/.test(s)) return 'Android';
  if (/web/.test(s)) return 'Web player';
  if (/windows/.test(s)) return 'Windows';
  if (/os x|osx|mac/.test(s)) return 'Mac';
  return /linux/.test(s) ? 'Linux' : 'Other';
}

// Accepts both exports Spotify offers: the full "Extended streaming history" and
// the one-year "Account data" one. IP address and username are deliberately dropped.
export function parseExport(data) {
  const bad = () => new Error('Not a Spotify streaming history file');
  if (!Array.isArray(data)) throw bad();
  const rows = [];
  let recognised = data.length === 0;
  for (const d of data) {
    let r = null;
    if (d && typeof d === 'object' && 'ms_played' in d && 'ts' in d) {
      recognised = true;
      const track = d.master_metadata_track_name, ep = d.episode_name;
      if (track || ep) r = {
        source: 'extended', ts: Date.parse(d.ts), ms: d.ms_played, kind: track ? 'track' : 'episode',
        track: track ?? ep,
        artist: (track ? d.master_metadata_album_artist_name : d.episode_show_name) ?? 'Unknown',
        album: track ? d.master_metadata_album_album_name ?? null : null,
        track_id: track ? d.spotify_track_uri?.split(':')[2] ?? null : null,
        skipped: d.reason_end === 'fwdbtn' || d.skipped === true ? 1 : 0,
        shuffle: bit(d.shuffle), offline: bit(d.offline), platform: platform(d.platform),
      };
    } else if (d && typeof d === 'object' && 'msPlayed' in d && 'endTime' in d) {
      recognised = true;
      const episode = 'episodeName' in d;
      const track = episode ? d.episodeName : d.trackName;
      if (track) r = {
        source: 'basic', ts: Date.parse(String(d.endTime).replace(' ', 'T') + 'Z'), ms: d.msPlayed,
        kind: episode ? 'episode' : 'track', track,
        artist: (episode ? d.podcastName : d.artistName) ?? 'Unknown', album: null, track_id: null,
      };
    }
    if (!r || !Number.isFinite(r.ts) || !Number.isFinite(r.ms) || r.ms <= 0) continue;
    r.at = r.ts - r.ms;
    r.key = songKey(r.track, r.artist);
    rows.push(r);
  }
  if (!recognised) throw bad();
  return rows;
}
