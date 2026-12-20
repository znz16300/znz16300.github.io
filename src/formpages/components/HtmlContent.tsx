import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { cn } from '@/lib/utils';
import '../formpages.css';

interface Props {
  html: string;
  /** Клік по фото, вставленому в текст (номер з 0) */
  onPhotoClick?: (index: number) => void;
  className?: string;
}

export function HtmlContent({ html, onPhotoClick, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Якщо зменшена копія фото не відкрилась — один раз пробуємо запасне посилання.
  // «error» не спливає, тому слухаємо в фазі захоплення.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onError = (e: Event) => {
      const img = e.target as HTMLImageElement;
      if (img instanceof HTMLImageElement && img.dataset.fallback && !img.dataset.fbDone) {
        img.dataset.fbDone = '1';
        img.src = img.dataset.fallback;
      }
    };
    el.addEventListener('error', onError, true);
    return () => el.removeEventListener('error', onError, true);
  }, []);

  const photoOf = (target: EventTarget) => (target as HTMLElement).closest?.('[data-photo]') ?? null;

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const fig = photoOf(e.target);
    if (fig && onPhotoClick) {
      e.preventDefault();
      onPhotoClick(Number(fig.getAttribute('data-photo')));
    }
  };
  const handleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const fig = photoOf(e.target);
    if (fig && onPhotoClick) {
      e.preventDefault();
      onPhotoClick(Number(fig.getAttribute('data-photo')));
    }
  };

  if (!html) return null;
  return (
    <div
      ref={ref}
      className={cn('fp-content', className)}
      onClick={handleClick}
      onKeyDown={handleKey}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
