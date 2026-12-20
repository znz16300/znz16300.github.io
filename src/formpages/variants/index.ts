import type { VariantDef, VariantId } from '../types';
import { CarouselBelow } from './CarouselBelow';
import { HeroCarousel } from './HeroCarousel';
import { HtmlOnly } from './HtmlOnly';
import { InlinePhotos } from './InlinePhotos';
import { MosaicGrid } from './MosaicGrid';
import { SlideshowTop } from './SlideshowTop';
import { SplitSidebar } from './SplitSidebar';
import { StoryFlow } from './StoryFlow';

/**
 * Реєстр варіантів. Щоб додати свій: створіть компонент у цій папці,
 * додайте id у VariantId (types.ts) і рядок сюди — з'явиться ?variant=<id або num>.
 */
export const VARIANTS: Record<VariantId, VariantDef> = {
  html: { num: 1, label: 'Тільки текст', description: 'HTML без фото', Component: HtmlOnly },
  carousel: { num: 2, label: 'Текст + карусель', description: 'Знизу карусель мініатюр, клік відкриває велику карусель', Component: CarouselBelow },
  inline: { num: 3, label: 'Фото по тексту', description: 'Позначки {{1}}, {{2}}… у тексті', Component: InlinePhotos },
  hero: { num: 4, label: 'Фото зверху + карусель', description: 'Перше фото зверху, решта — маленькою каруселлю знизу', Component: HeroCarousel },
  grid: { num: 5, label: 'Мозаїка', description: 'Текст і сітка фото під ним', wide: true, Component: MosaicGrid },
  split: { num: 6, label: 'Два стовпці', description: 'Текст ліворуч, фото праворуч', wide: true, Component: SplitSidebar },
  story: { num: 7, label: 'Оповідь', description: 'Фото самі розставляються між абзацами', Component: StoryFlow },
  slideshow: { num: 8, label: 'Слайдер зверху', description: 'Фото, що самі гортаються, над текстом', wide: true, Component: SlideshowTop },
};

/** Приймає id ('inline'), номер ('3' або 3) чи сміття — завжди повертає існуючий варіант. */
export function resolveVariant(value: string | number | undefined | null, fallback: VariantId = 'carousel'): VariantId {
  const v = String(value ?? '').trim().toLowerCase();
  const lead = v.match(/^\d+/)?.[0] ?? v.match(/^[a-z]+/)?.[0] ?? v; // «3 — Фото по тексту» → «3»
  if (lead in VARIANTS) return lead as VariantId;
  const byNum = (Object.keys(VARIANTS) as VariantId[]).find((k) => String(VARIANTS[k].num) === lead);
  return byNum ?? fallback;
}
