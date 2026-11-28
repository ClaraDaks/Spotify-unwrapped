import { useState, type ReactNode } from 'react';
import type { SectionId } from './Sidebar';
import { Music, type LucideIcon } from 'lucide-react';

export function Art({ src, className = '' }: { src: string | null; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src)
    return <div className={`bg-zinc-800 flex items-center justify-center text-zinc-600 flex-shrink-0 ${className}`}><Music className="w-1/3 h-1/3" /></div>;
  return <img src={src} alt="" loading="lazy" className={`object-cover flex-shrink-0 ${className}`} onError={() => setFailed(src)} />;
}

export function Section({ id, icon: Icon, title, note, children }: { id?: SectionId; icon: LucideIcon; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={-1} className="scroll-mt-20 xl:scroll-mt-8 outline-none">
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <Icon className="w-6 h-6 text-green-500" />
        <h2 className="text-3xl">{title}</h2>
        {note && <span className="text-sm text-zinc-400">{note}</span>}
      </div>
      {children}
    </section>
  );
}

export function MoreButton({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="mt-4 px-5 py-2 rounded-full bg-zinc-800 text-sm text-zinc-300 hover:bg-zinc-700">Show more</button>;
}

export function useMore<T>(items: T[], step: number) {
  const [n, setN] = useState(step);
  return [items.slice(0, n), items.length > n ? <MoreButton onClick={() => setN(n + step)} /> : null] as const;
}

export const pill = (on: boolean) => `px-4 py-2 rounded-full text-sm ${on ? 'bg-green-500 text-black' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`;
