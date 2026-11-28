import { useEffect, useRef, useState } from 'react';
import { BarChart3, Compass, Crown, Disc3, History, Lightbulb, Music, Repeat, Star, Zap, type LucideIcon } from 'lucide-react';

const ALL = [
  ['overview', 'Overview', Zap],
  ['artists', 'Top Artists', Crown],
  ['songs', 'Top Songs', Music],
  ['replay', 'On Replay', Repeat],
  ['albums', 'Top Albums', Disc3],
  ['facts', 'Nice to Know', Lightbulb],
  ['patterns', 'Patterns', BarChart3],
  ['discoveries', 'Discoveries', Compass],
  ['history', 'History', History],
  ['spotify', "Spotify's Ranking", Star],
] as const satisfies readonly (readonly [string, string, LucideIcon])[];

export type SectionId = (typeof ALL)[number][0];

// Left column on wide screens, sticky horizontal bar on smaller ones.
export function Sidebar({ ids }: { ids: SectionId[] }) {
  const [active, setActive] = useState<SectionId>(ids[0]);
  const nav = useRef<HTMLElement>(null);
  const key = ids.join();

  useEffect(() => {
    const list = key.split(',') as SectionId[];
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      const atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setActive(atBottom ? list[list.length - 1] : current);
    };
    const schedule = () => { frame ||= requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [key]);

  // Keep the highlighted item visible inside the bar, without moving the page.
  useEffect(() => {
    const el = nav.current, item = el?.querySelector<HTMLElement>('[aria-current]');
    if (el && item) el.scrollTo({ left: item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2 });
  }, [active]);

  const jump = (id: SectionId) => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    el?.focus({ preventScroll: true });
  };

  return (
    <nav ref={nav} aria-label="Sections" className="sticky top-0 z-20 -mx-4 px-4 py-3 flex gap-2 overflow-x-auto [scrollbar-width:none] bg-black/90 xl:mx-0 xl:px-0 xl:py-8 xl:flex-col xl:gap-1 xl:w-52 xl:flex-shrink-0 xl:self-start xl:max-h-screen xl:overflow-y-auto xl:bg-transparent">
      {ALL.filter(([id]) => ids.includes(id)).map(([id, label, Icon]) => (
        <button
          key={id}
          onClick={() => jump(id)}
          aria-current={active === id ? 'location' : undefined}
          className={`flex items-center gap-3 flex-shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm text-left xl:rounded-lg xl:py-3 ${active === id ? 'bg-green-500 text-black' : 'text-zinc-300 bg-zinc-800 hover:bg-zinc-700 xl:bg-transparent xl:hover:bg-zinc-800'}`}
        >
          <Icon className="w-4 h-4 flex-shrink-0" />{label}
        </button>
      ))}
    </nav>
  );
}
