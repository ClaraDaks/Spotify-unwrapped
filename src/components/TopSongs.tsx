import { Music, TrendingUp } from 'lucide-react';
import { Song } from '../utils/mockData';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface TopSongsProps {
  songs: Song[];
}

export function TopSongs({ songs }: TopSongsProps) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <Music className="w-6 h-6 text-green-500" />
        <h2 className="text-3xl">Your Top Songs</h2>
      </div>
      
      <div className="bg-zinc-900 rounded-lg p-6">
        <div className="space-y-3">
          {songs.map((song, index) => (
            <div
              key={song.id}
              className="flex items-center gap-4 p-3 rounded-lg hover:bg-zinc-800 transition-all group cursor-pointer"
            >
              <div className="text-2xl text-zinc-400 group-hover:text-green-500 transition-colors w-8 flex-shrink-0">
                {index + 1}
              </div>
              
              <ImageWithFallback
                src={song.albumCover}
                alt={song.title}
                className="w-14 h-14 rounded object-cover"
              />
              
              <div className="flex-1 min-w-0">
                <h3 className="truncate">{song.title}</h3>
                <p className="text-sm text-zinc-400 truncate">{song.artist}</p>
              </div>
              
              <div className="text-right flex-shrink-0">
                <div className="flex items-center gap-1 text-green-500">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm">{song.playCount}</span>
                </div>
                <p className="text-xs text-zinc-400">{song.duration}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
