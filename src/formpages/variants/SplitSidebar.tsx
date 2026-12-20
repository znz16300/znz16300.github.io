import { PhotoImg } from '../components/PhotoImg';
import type { VariantProps } from '../types';
import { Body, usePrepared } from './shared';

const MAX_SIDE_THUMBS = 5;

/** 6. Два стовпці: зліва текст, справа (на великих екранах — «прилипає» при прокручуванні) велике фото і міні-сітка. */
export function SplitSidebar({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'strip');
  const [first, ...others] = page.photos;
  const shown = others.slice(0, MAX_SIDE_THUMBS);
  const hidden = others.length - shown.length;

  return (
    <div className={first ? 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]' : ''}>
      <Body html={html} open={open} />
      {first && (
        <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
          <button
            type="button"
            onClick={() => open(0)}
            aria-label="Відкрити фото 1"
            className="group block w-full overflow-hidden rounded-2xl bg-gray-200 shadow-lg focus-visible:ring-4 focus-visible:ring-blue-400 dark:bg-gray-700"
          >
            <PhotoImg photo={first} size={800} eager className="h-auto max-h-[60vh] w-full object-cover transition duration-500 group-hover:scale-105" />
          </button>
          {shown.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {shown.map((photo, k) => {
                const index = k + 1;
                const last = k === shown.length - 1 && hidden > 0;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => open(index)}
                    aria-label={`Відкрити фото ${index + 1}`}
                    className="group relative aspect-square overflow-hidden rounded-lg bg-gray-200 focus-visible:ring-4 focus-visible:ring-blue-400 dark:bg-gray-700"
                  >
                    <PhotoImg photo={photo} size={300} className="h-full w-full object-cover transition duration-300 group-hover:scale-110" />
                    {last && (
                      <span className="absolute inset-0 grid place-items-center bg-black/55 text-lg font-bold text-white">+{hidden}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
