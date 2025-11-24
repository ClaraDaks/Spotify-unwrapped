import { Disc3, Heart } from 'lucide-react';
import { Album } from '../utils/mockData';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface TopAlbumsProps {
  albums: Album[];
}

export function TopAlbums({ albums }: TopAlbumsProps) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <Disc3 className="w-6 h-6 text-green-500" />
        <h2 className="text-3xl">Your Top Albums</h2>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {albums.map((album, index) => (
          <div
            key={album.id}
            className="bg-zinc-900 rounded-lg p-4 hover:bg-zinc-800 transition-all group cursor-pointer"
          >
            <div className="relative mb-3">
              <ImageWithFallback
                src={album.cover}
                alt={album.title}
                className="w-full aspect-square rounded object-cover"
              />
              <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-full px-2 py-1 text-xs">
                #{index + 1}
              </div>
            </div>
            
            <h3 className="truncate mb-1">{album.title}</h3>
            <p className="text-sm text-zinc-400 truncate mb-2">{album.artist}</p>
            
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>{album.playCount} plays</span>
              {album.isFavorite && <Heart className="w-4 h-4 fill-green-500 text-green-500" />}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
