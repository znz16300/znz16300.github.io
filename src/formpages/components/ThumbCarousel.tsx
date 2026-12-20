import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FormPhoto } from '../types';
import { PhotoImg } from './PhotoImg';

export interface CarouselItem {
  photo: FormPhoto;
  /** номер фото в загальному списку (з 0) — саме його отримує onOpen */
  index: number;
}

interface Props {
  items: CarouselItem[];
  onOpen: (index: number) => void;
  className?: string;
}

/** Стрічка маленьких фото з прокруткою (свайп / колесо / стрілки). Клік — відкриває велику карусель. */
export function ThumbCarousel({ items, onOpen, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, items.length]);

  const scroll = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });

  if (!items.length) return null;
  const arrow =
    'absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white p-2 text-gray-800 shadow-lg ring-1 ring-black/10 transition hover:bg-gray-100 sm:block dark:bg-gray-800 dark:text-white';

  return (
    <div className={cn('relative', className)}>
      {edge.left && (
        <button type="button" aria-label="Назад" onClick={() => scroll(-1)} className={cn(arrow, '-left-3')}>
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      <div
        ref={ref}
        onScroll={update}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:thin]"
      >
        {items.map(({ photo, index }) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`Відкрити фото ${index + 1}`}
            className="group relative h-24 w-32 shrink-0 snap-start overflow-hidden rounded-lg bg-gray-200 shadow ring-offset-2 transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-28 sm:w-40 dark:bg-gray-700"
          >
            <PhotoImg
              photo={photo}
              size={400}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
            />
          </button>
        ))}
      </div>
      {edge.right && (
        <button type="button" aria-label="Далі" onClick={() => scroll(1)} className={cn(arrow, '-right-3')}>
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
