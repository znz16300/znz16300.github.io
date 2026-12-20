import { ThumbCarousel } from '../components/ThumbCarousel';
import type { VariantProps } from '../types';
import { Body, SectionTitle, usePrepared } from './shared';

/** 2. Текст, а знизу — карусель мініатюр; клік відкриває велику карусель у модальному вікні. */
export function CarouselBelow({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'strip');
  return (
    <>
      <Body html={html} open={open} />
      {page.photos.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Фото</SectionTitle>
          <ThumbCarousel items={page.photos.map((photo, index) => ({ photo, index }))} onOpen={open} />
        </section>
      )}
    </>
  );
}
