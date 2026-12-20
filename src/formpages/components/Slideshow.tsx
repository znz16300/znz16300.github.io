import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FormPhoto } from '../types';
import { PhotoImg } from './PhotoImg';

interface Props {
  photos: FormPhoto[];
  onOpen: (index: number) => void;
  /** пауза між слайдами, мс */
  interval?: number;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Слайдер, що сам гортається (зупиняється при наведенні й за prefers-reduced-motion). Клік — велика карусель. */
export function Slideshow({ photos, onOpen, interval = 5000 }: Props) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = photos.length;

  useEffect(() => {
    if (n < 2 || paused || reducedMotion()) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), interval);
    return () => clearInterval(t);
  }, [n, paused, interval]);

  if (!n) return null;
  const step = (d: number) => setI((x) => (x + d + n) % n);
  const btn = 'absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white transition hover:bg-black/70';

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="слайдер"
    >
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-gray-900 shadow-lg">
        {photos.map((p, k) => (
          <button
            key={p.id}
            type="button"
            tabIndex={k === i ? 0 : -1}
            aria-hidden={k !== i}
            onClick={() => onOpen(k)}
            className={cn(
              'absolute inset-0 cursor-zoom-in transition-opacity duration-700',
              k === i ? 'opacity-100' : 'pointer-events-none opacity-0',
            )}
          >
            {Math.abs(k - i) <= 1 || (i === 0 && k === n - 1) || (i === n - 1 && k === 0) ? (
              <>
                <PhotoImg photo={p} size={400} aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
                <PhotoImg photo={p} size={1400} eager={k === 0} className="relative h-full w-full object-contain" />
              </>
            ) : null}
          </button>
        ))}
        {n > 1 && (
          <>
            <button type="button" aria-label="Попередній слайд" onClick={() => step(-1)} className={cn(btn, 'left-3')}>
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" aria-label="Наступний слайд" onClick={() => step(1)} className={cn(btn, 'right-3')}>
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {photos.map((p, k) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Слайд ${k + 1}`}
              aria-current={k === i}
              onClick={() => setI(k)}
              className={cn('h-2.5 rounded-full transition-all', k === i ? 'w-7 bg-blue-600 dark:bg-blue-400' : 'w-2.5 bg-gray-300 hover:bg-gray-400 dark:bg-gray-500')}
            />
          ))}
        </div>
      )}
    </div>
  );
}
