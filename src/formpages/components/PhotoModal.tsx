import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, ExternalLink, Loader2, X } from 'lucide-react';
import { sizedImageUrl } from '@/components/common/LazyImage';
import { cn } from '@/lib/utils';
import { photoOriginal, photoSrc } from '../photos';
import type { FormPhoto } from '../types';
import { PhotoImg } from './PhotoImg';

interface Props {
  photos: FormPhoto[];
  /** Номер відкритого фото; null — модалка закрита */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  title?: string;
}

const SWIPE_PX = 50;

/**
 * Велика карусель у модальному вікні.
 * Керування: стрілки на екрані й клавіатурі, свайп пальцем, Esc / ✕ / клік повз фото — закрити,
 * стрічка мініатюр знизу.
 */
export function PhotoModal({ photos, index, onIndexChange, title }: Props) {
  const open = index !== null && photos.length > 0;
  const count = photos.length;
  const [dx, setDx] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const activeThumb = useRef<HTMLButtonElement>(null);

  const go = useCallback(
    (step: number) => {
      if (index === null || count < 2) return;
      onIndexChange((index + step + count) % count);
    },
    [index, count, onIndexChange],
  );

  useEffect(() => setLoaded(false), [index]);

  // підвантажуємо сусідні фото наперед
  useEffect(() => {
    if (!open || index === null || count < 2) return;
    [1, -1].forEach((s) => {
      const p = photos[(index + s + count) % count];
      new Image().src = sizedImageUrl(photoSrc(p), 1600);
    });
  }, [open, index, count, photos]);

  useEffect(() => {
    activeThumb.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [index]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return; // стрілки лишаються звичайними кнопками
    drag.current = { x: e.clientX, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const d = e.clientX - drag.current.x;
    if (Math.abs(d) > 6) drag.current.moved = true;
    setDx(d);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    const delta = dx;
    setDx(0);
    if (!d) return;
    if (Math.abs(delta) > SWIPE_PX) go(delta < 0 ? 1 : -1);
    else if (!d.moved && e.target === e.currentTarget) onIndexChange(null); // клік по тлу
  };

  if (!open || index === null) return null;
  const photo = photos[index];

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onIndexChange(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/95" />
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(1);
            if (e.key === 'ArrowLeft') go(-1);
          }}
          className="fixed inset-0 z-[101] flex flex-col text-white outline-none"
        >
          <Dialog.Title className="sr-only">{title ? `${title}: фото ${index + 1}` : `Фото ${index + 1}`}</Dialog.Title>

          <div className="flex items-center gap-3 px-4 py-3">
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold tabular-nums">
              {index + 1} / {count}
            </span>
            <a
              href={photoOriginal(photo)}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm text-white/80 hover:bg-white/15 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" /> Оригінал
            </a>
            <Dialog.Close
              aria-label="Закрити"
              className="rounded-full bg-white/15 p-2 transition hover:bg-red-500 focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>

          <div
            className="relative flex min-h-0 flex-1 touch-pan-y select-none items-center justify-center px-2 sm:px-16"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null;
              setDx(0);
            }}
          >
            {!loaded && <Loader2 className="absolute h-8 w-8 animate-spin text-white/70" />}
            <PhotoImg
              key={photo.id}
              photo={photo}
              size={1600}
              eager
              draggable={false}
              alt={`Фото ${index + 1}`}
              onLoad={() => setLoaded(true)}
              style={{ transform: `translateX(${dx}px)`, transition: dx ? 'none' : 'transform .2s' }}
              className={cn(
                'pointer-events-none max-h-full max-w-full rounded-lg object-contain shadow-2xl',
                loaded ? 'opacity-100' : 'opacity-0',
              )}
            />
            {count > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Попереднє фото"
                  onClick={() => go(-1)}
                  className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/15 p-3 transition hover:bg-white/30 sm:block"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  aria-label="Наступне фото"
                  onClick={() => go(1)}
                  className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/15 p-3 transition hover:bg-white/30 sm:block"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {count > 1 && (
            <div className="flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:thin]">
              <div className="mx-auto flex gap-2">
                {photos.map((p, i) => (
                  <button
                    key={p.id}
                    ref={i === index ? activeThumb : undefined}
                    type="button"
                    aria-label={`Фото ${i + 1}`}
                    aria-current={i === index}
                    onClick={() => onIndexChange(i)}
                    className={cn(
                      'h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 transition sm:h-16 sm:w-16',
                      i === index ? 'border-yellow-400 opacity-100' : 'border-transparent opacity-50 hover:opacity-100',
                    )}
                  >
                    <PhotoImg photo={p} size={160} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
