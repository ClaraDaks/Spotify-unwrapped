import { Crown, Play } from 'lucide-react';
import { Artist } from '../utils/mockData';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface TopArtistsProps {
  artists: Artist[];
}

export function TopArtists({ artists }: TopArtistsProps) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <Crown className="w-6 h-6 text-green-500" />
        <h2 className="text-3xl">Your Top Artists</h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {artists.map((artist, index) => (
          <div
            key={artist.id}
            className="bg-zinc-900 rounded-lg p-6 hover:bg-zinc-800 transition-all group cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="relative">
                <div className="text-5xl opacity-30 absolute -top-2 -left-2 group-hover:opacity-50 transition-opacity">
                  {index + 1}
                </div>
                <ImageWithFallback
                  src={artist.image}
                  alt={artist.name}
                  className="w-24 h-24 rounded-full object-cover relative z-10"
                />
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="text-xl mb-1 truncate">{artist.name}</h3>
                <p className="text-green-500 mb-2">{artist.genre}</p>
                <div className="flex items-center gap-2 text-zinc-400 text-sm">
                  <Play className="w-4 h-4" />
                  <span>{artist.playCount.toLocaleString()} plays</span>
                </div>
                <p className="text-zinc-400 text-sm mt-2">
                  {artist.minutesListened.toLocaleString()} minutes
                </p>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <p className="text-sm text-zinc-400 mb-2">Top Songs:</p>
              <ul className="space-y-1">
                {artist.topSongs.slice(0, 3).map((song, i) => (
                  <li key={i} className="text-sm text-zinc-300 truncate">
                    {i + 1}. {song}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
