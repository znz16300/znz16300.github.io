import { Slideshow } from '../components/Slideshow';
import type { VariantProps } from '../types';
import { Body, usePrepared } from './shared';

/** 8. Зверху слайдер, що сам гортає фото (клік — велика карусель), під ним текст. */
export function SlideshowTop({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'strip');
  return (
    <>
      <div className="mb-8">
        <Slideshow photos={page.photos} onOpen={open} />
      </div>
      <Body html={html} open={open} />
    </>
  );
}
