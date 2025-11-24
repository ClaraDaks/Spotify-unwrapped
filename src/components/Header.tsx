import { Music2, Sparkles } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-gradient-to-r from-green-600 via-green-500 to-emerald-500 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <Music2 className="w-10 h-10" />
          <h1 className="text-4xl md:text-5xl">Your Music Unwrapped</h1>
          <Sparkles className="w-8 h-8" />
        </div>
        <p className="text-lg opacity-90">
          Discover your listening stats anytime, any day of the year
        </p>
      </div>
    </header>
  );
}
