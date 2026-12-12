// Зображення, що вантажиться лише коли наближається до екрана, і в потрібному розмірі.
//
// Для фото з Google Drive / lh3.googleusercontent.com/d/<id> підставляємо розмір (=w640),
// тож у картку 300 px не качається оригінал на кілька мегабайт.
// Якщо зменшена версія не відкрилась — пробуємо оригінальне посилання, потім заглушку.
import { forwardRef, type ImgHTMLAttributes, type SyntheticEvent } from 'react';

const DRIVE_ID = /(?:\/d\/|[?&]id=)([-\w]{20,})/;

/** Посилання на зменшену версію фото потрібної ширини (для Drive/lh3); інші URL — без змін. */
export function sizedImageUrl(url: string | undefined, width: number): string {
  if (!url) return '';
  const u = url.trim();
  if (
    /^https?:\/\/(drive|docs)\.google\.com\//.test(u) ||
    u.includes('lh3.googleusercontent.com/d/')
  ) {
    const id = u.match(DRIVE_ID)?.[1];
    if (id) return `https://lh3.googleusercontent.com/d/${id}=w${width}`;
  }
  return u;
}

/** Перше фото з поля таблиці, де кілька посилань розділені комою або новим рядком. */
export const firstPhoto = (field: string | undefined): string =>
  (field ?? '').split(/(?:\n|, |,)/)[0].trim();

interface LazyImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | undefined;
  /** Бажана ширина в пікселях (з запасом під Retina: картка 320 px → 640) */
  size?: number;
  /** Картинка на випадок, якщо фото не відкрилось */
  fallback?: string;
  /** Для першого екрана (головне фото) — вантажити одразу */
  eager?: boolean;
}

export const LazyImage = forwardRef<HTMLImageElement, LazyImageProps>(
  ({ src, size = 640, fallback, eager, onError, ...rest }, ref) => {
    const original = (src ?? '').trim();
    const sized = sizedImageUrl(original, size);

    const handleError = (e: SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      const step = img.dataset.step ?? '0';
      if (step === '0' && sized !== original) {
        img.dataset.step = '1';
        img.src = original;
      } else if (step !== '2' && fallback) {
        img.dataset.step = '2';
        img.src = fallback;
      }
      onError?.(e);
    };

    return (
      <img
        ref={ref}
        src={sized || fallback}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={handleError}
        {...rest}
      />
    );
  },
);
LazyImage.displayName = 'LazyImage';
