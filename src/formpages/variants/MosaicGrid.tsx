import { PhotoImg } from '../components/PhotoImg';
import { cn } from '@/lib/utils';
import type { VariantProps } from '../types';
import { Body, SectionTitle, usePrepared } from './shared';

/** 5. Текст і під ним мозаїка: перше фото вдвічі більше, решта — квадратна сітка. */
export function MosaicGrid({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'strip');
  return (
    <>
      <Body html={html} open={open} />
      {page.photos.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Фотогалерея</SectionTitle>
          <div className="grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {page.photos.map((photo, i) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => open(i)}
                aria-label={`Відкрити фото ${i + 1}`}
                className={cn(
                  'group relative aspect-square overflow-hidden rounded-xl bg-gray-200 shadow focus-visible:ring-4 focus-visible:ring-blue-400 dark:bg-gray-700',
                  i === 0 && page.photos.length > 2 && 'col-span-2 row-span-2',
                )}
              >
                <PhotoImg
                  photo={photo}
                  size={i === 0 ? 900 : 500}
                  eager={i === 0}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
