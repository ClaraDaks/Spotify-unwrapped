import { TimePeriod } from '../App.tsx';

export interface Artist {
  id: string;
  name: string;
  image: string;
  genre: string;
  playCount: number;
  minutesListened: number;
  topSongs: string[];
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  albumCover: string;
  playCount: number;
  duration: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  cover: string;
  playCount: number;
  isFavorite: boolean;
}

export interface MusicData {
  topArtists: Artist[];
  topSongs: Song[];
  topAlbums: Album[];
  stats: {
    totalMinutes: number;
    totalTracks: number;
    uniqueArtists: number;
    topGenre: string;
  };
  listeningByHour: Array<{ hour: string; plays: number }>;
  genreDistribution: Array<{ name: string; value: number }>;
  listeningTrend: Array<{ date: string; minutes: number }>;
}

const artists = [
  { name: 'The Weeknd', genre: 'R&B', topSongs: ['Blinding Lights', 'Starboy', 'The Hills'] },
  { name: 'Taylor Swift', genre: 'Pop', topSongs: ['Anti-Hero', 'Cruel Summer', 'Blank Space'] },
  { name: 'Drake', genre: 'Hip-Hop', topSongs: ['God\'s Plan', 'One Dance', 'Hotline Bling'] },
  { name: 'Billie Eilish', genre: 'Alternative', topSongs: ['bad guy', 'everything i wanted', 'lovely'] },
  { name: 'Ed Sheeran', genre: 'Pop', topSongs: ['Shape of You', 'Perfect', 'Thinking Out Loud'] },
  { name: 'Dua Lipa', genre: 'Pop', topSongs: ['Levitating', 'Don\'t Start Now', 'New Rules'] },
];

const songs = [
  { title: 'Blinding Lights', artist: 'The Weeknd', duration: '3:20' },
  { title: 'Anti-Hero', artist: 'Taylor Swift', duration: '3:20' },
  { title: 'As It Was', artist: 'Harry Styles', duration: '2:47' },
  { title: 'Heat Waves', artist: 'Glass Animals', duration: '3:58' },
  { title: 'Levitating', artist: 'Dua Lipa', duration: '3:23' },
  { title: 'good 4 u', artist: 'Olivia Rodrigo', duration: '2:58' },
  { title: 'Stay', artist: 'The Kid LAROI, Justin Bieber', duration: '2:21' },
  { title: 'Peaches', artist: 'Justin Bieber', duration: '3:18' },
  { title: 'Save Your Tears', artist: 'The Weeknd', duration: '3:35' },
  { title: 'Shivers', artist: 'Ed Sheeran', duration: '3:27' },
];

const albums = [
  { title: 'After Hours', artist: 'The Weeknd' },
  { title: 'Midnights', artist: 'Taylor Swift' },
  { title: 'Harry\'s House', artist: 'Harry Styles' },
  { title: 'Future Nostalgia', artist: 'Dua Lipa' },
  { title: 'SOUR', artist: 'Olivia Rodrigo' },
  { title: 'Happier Than Ever', artist: 'Billie Eilish' },
  { title: '=', artist: 'Ed Sheeran' },
  { title: 'Certified Lover Boy', artist: 'Drake' },
  { title: 'Planet Her', artist: 'Doja Cat' },
  { title: 'An Evening with Silk Sonic', artist: 'Silk Sonic' },
];

export function generateMockData(period: TimePeriod): MusicData {
  const multiplier = {
    week: 0.25,
    month: 1,
    year: 12,
    'all-time': 36,
  }[period];

  return {
    topArtists: artists.slice(0, 6).map((artist, index) => ({
      id: `artist-${index}`,
      name: artist.name,
      image: `https://images.unsplash.com/photo-${1500000000000 + index * 100000}?w=200&h=200&fit=crop`,
      genre: artist.genre,
      playCount: Math.floor((500 - index * 50) * multiplier),
      minutesListened: Math.floor((2000 - index * 200) * multiplier),
      topSongs: artist.topSongs,
    })),
    
    topSongs: songs.map((song, index) => ({
      id: `song-${index}`,
      title: song.title,
      artist: song.artist,
      albumCover: `https://images.unsplash.com/photo-${1510000000000 + index * 50000}?w=100&h=100&fit=crop`,
      playCount: Math.floor((300 - index * 20) * multiplier),
      duration: song.duration,
    })),
    
    topAlbums: albums.map((album, index) => ({
      id: `album-${index}`,
      title: album.title,
      artist: album.artist,
      cover: `https://images.unsplash.com/photo-${1520000000000 + index * 30000}?w=300&h=300&fit=crop`,
      playCount: Math.floor((200 - index * 15) * multiplier),
      isFavorite: index % 3 === 0,
    })),
    
    stats: {
      totalMinutes: Math.floor(15000 * multiplier),
      totalTracks: Math.floor(450 * multiplier),
      uniqueArtists: Math.floor(120 * multiplier),
      topGenre: 'Pop',
    },
    
    listeningByHour: [
      { hour: '6AM', plays: Math.floor(15 * multiplier) },
      { hour: '9AM', plays: Math.floor(45 * multiplier) },
      { hour: '12PM', plays: Math.floor(35 * multiplier) },
      { hour: '3PM', plays: Math.floor(60 * multiplier) },
      { hour: '6PM', plays: Math.floor(80 * multiplier) },
      { hour: '9PM', plays: Math.floor(95 * multiplier) },
      { hour: '12AM', plays: Math.floor(40 * multiplier) },
    ],
    
    genreDistribution: [
      { name: 'Pop', value: 35 },
      { name: 'R&B', value: 25 },
      { name: 'Hip-Hop', value: 20 },
      { name: 'Alternative', value: 12 },
      { name: 'Rock', value: 8 },
    ],
    
    listeningTrend: period === 'week' 
      ? [
          { date: 'Mon', minutes: Math.floor(200 * multiplier) },
          { date: 'Tue', minutes: Math.floor(180 * multiplier) },
          { date: 'Wed', minutes: Math.floor(220 * multiplier) },
          { date: 'Thu', minutes: Math.floor(195 * multiplier) },
          { date: 'Fri', minutes: Math.floor(250 * multiplier) },
          { date: 'Sat', minutes: Math.floor(300 * multiplier) },
          { date: 'Sun', minutes: Math.floor(280 * multiplier) },
        ]
      : period === 'month'
      ? [
          { date: 'Week 1', minutes: Math.floor(1200 * multiplier) },
          { date: 'Week 2', minutes: Math.floor(1100 * multiplier) },
          { date: 'Week 3', minutes: Math.floor(1400 * multiplier) },
          { date: 'Week 4', minutes: Math.floor(1300 * multiplier) },
        ]
      : period === 'year'
      ? [
          { date: 'Jan', minutes: Math.floor(1000 * multiplier) },
          { date: 'Feb', minutes: Math.floor(950 * multiplier) },
          { date: 'Mar', minutes: Math.floor(1100 * multiplier) },
          { date: 'Apr', minutes: Math.floor(1050 * multiplier) },
          { date: 'May', minutes: Math.floor(1200 * multiplier) },
          { date: 'Jun', minutes: Math.floor(1150 * multiplier) },
          { date: 'Jul', minutes: Math.floor(1300 * multiplier) },
          { date: 'Aug', minutes: Math.floor(1250 * multiplier) },
          { date: 'Sep', minutes: Math.floor(1100 * multiplier) },
          { date: 'Oct', minutes: Math.floor(1180 * multiplier) },
          { date: 'Nov', minutes: Math.floor(1220 * multiplier) },
          { date: 'Dec', minutes: Math.floor(1400 * multiplier) },
        ]
      : [
          { date: '2021', minutes: Math.floor(12000 * 0.8) },
          { date: '2022', minutes: Math.floor(14000 * 0.9) },
          { date: '2023', minutes: Math.floor(15000 * 1) },
          { date: '2024', minutes: Math.floor(16000 * 1.1) },
        ],
  };
}