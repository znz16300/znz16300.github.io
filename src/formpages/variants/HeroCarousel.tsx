import { FramedPhoto } from '../components/FramedPhoto';
import { ThumbCarousel } from '../components/ThumbCarousel';
import type { VariantProps } from '../types';
import { Body, SectionTitle, usePrepared } from './shared';

/** 4. Перше фото зверху на всю ширину, далі текст, знизу — маленькі решта фото (клік — велика карусель). */
export function HeroCarousel({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'strip');
  const [first, ...others] = page.photos;
  return (
    <>
      {first && <FramedPhoto photo={first} eager onClick={() => open(0)} className="mb-8" />}
      <Body html={html} open={open} />
      {others.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Більше фото</SectionTitle>
          <ThumbCarousel items={others.map((photo, i) => ({ photo, index: i + 1 }))} onOpen={open} />
        </section>
      )}
    </>
  );
}
