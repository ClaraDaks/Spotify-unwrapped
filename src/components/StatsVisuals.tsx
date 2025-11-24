import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Clock, Headphones, Calendar, Zap } from 'lucide-react';
import { MusicData } from '../utils/mockData';

interface StatsVisualsProps {
  data: MusicData;
}

const COLORS = ['#22c55e', '#10b981', '#059669', '#047857', '#065f46'];

export function StatsVisuals({ data }: StatsVisualsProps) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <Zap className="w-6 h-6 text-green-500" />
        <h2 className="text-3xl">Your Listening Stats</h2>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-6 h-6" />
            <h3 className="text-lg">Total Minutes</h3>
          </div>
          <p className="text-4xl">{data.stats.totalMinutes.toLocaleString()}</p>
        </div>
        
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <Headphones className="w-6 h-6" />
            <h3 className="text-lg">Total Tracks</h3>
          </div>
          <p className="text-4xl">{data.stats.totalTracks.toLocaleString()}</p>
        </div>
        
        <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="w-6 h-6" />
            <h3 className="text-lg">Artists Explored</h3>
          </div>
          <p className="text-4xl">{data.stats.uniqueArtists}</p>
        </div>
        
        <div className="bg-gradient-to-br from-pink-600 to-pink-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="w-6 h-6" />
            <h3 className="text-lg">Top Genre</h3>
          </div>
          <p className="text-2xl">{data.stats.topGenre}</p>
        </div>
      </div>
      
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Listening by Hour */}
        <div className="bg-zinc-900 rounded-lg p-6">
          <h3 className="text-xl mb-4">Listening by Hour</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.listeningByHour}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="hour" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                labelStyle={{ color: '#fff' }}
              />
              <Bar dataKey="plays" fill="#22c55e" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {/* Genre Distribution */}
        <div className="bg-zinc-900 rounded-lg p-6">
          <h3 className="text-xl mb-4">Genre Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data.genreDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {data.genreDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        {/* Listening Trend */}
        <div className="bg-zinc-900 rounded-lg p-6 lg:col-span-2">
          <h3 className="text-xl mb-4">Listening Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.listeningTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }}
                labelStyle={{ color: '#fff' }}
              />
              <Line 
                type="monotone" 
                dataKey="minutes" 
                stroke="#22c55e" 
                strokeWidth={3}
                dot={{ fill: '#22c55e', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
