import { useState } from 'react';
import { Header } from './components/Header';
import { TimePeriodSelector } from './components/TimePeriodSelector';
import { TopArtists } from './components/TopArtists';
import { TopSongs } from './components/TopSongs';
import { TopAlbums } from './components/TopAlbums';
import { StatsVisuals } from './components/StatsVisuals';
import { generateMockData } from './utils/mockData';

export type TimePeriod = 'week' | 'month' | 'year' | 'all-time';

export default function App() {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('month');
  const data = generateMockData(timePeriod);

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-zinc-900 to-black text-white">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <TimePeriodSelector 
          selected={timePeriod} 
          onChange={setTimePeriod}
        />
        
        <div className="space-y-12">
          <TopArtists artists={data.topArtists} />
          <TopSongs songs={data.topSongs} />
          <TopAlbums albums={data.topAlbums} />
          <StatsVisuals data={data} />
        </div>
      </main>
    </div>
  );
}
