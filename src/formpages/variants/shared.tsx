import { useMemo } from 'react';
import { HtmlContent } from '../components/HtmlContent';
import { prepareContent, type PlaceMode, type Prepared } from '../content';
import type { FormPhoto } from '../types';

/** Підготований (очищений, з розставленими фото) текст сторінки. */
export function usePrepared(html: string, photos: FormPhoto[], mode: PlaceMode): Prepared {
  return useMemo(() => prepareContent(html, photos, mode), [html, photos, mode]);
}

export function Body({ html, open }: { html: string; open: (i: number) => void }) {
  return <HtmlContent html={html} onPhotoClick={open} />;
}

export const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-gray-100">{children}</h2>
);
