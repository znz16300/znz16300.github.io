import { ThumbCarousel } from '../components/ThumbCarousel';
import type { VariantProps } from '../types';
import { Body, SectionTitle, usePrepared } from './shared';

/**
 * 3. Фото по тексту: {{1}} — перше завантажене фото, {{2}} — друге…
 *    Вирівнювання: {{1:left}}, {{1:right}}, {{1:center}} (за замовчуванням), {{1:wide}}.
 *    Фото, яких у тексті немає, показуються знизу стрічкою.
 */
export function InlinePhotos({ page, open }: VariantProps) {
  const { html, used } = usePrepared(page.html, page.photos, 'inline');
  const rest = page.photos.map((photo, index) => ({ photo, index })).filter((x) => !used.includes(x.index));
  return (
    <>
      <Body html={html} open={open} />
      {rest.length > 0 && (
        <section className="mt-10">
          <SectionTitle>{used.length ? 'Ще фото' : 'Фото'}</SectionTitle>
          <ThumbCarousel items={rest} onOpen={open} />
        </section>
      )}
    </>
  );
}
