import type { VariantProps } from '../types';
import { Body, usePrepared } from './shared';

/**
 * 7. «Оповідь»: розмітка {{n}} не потрібна — фото самі розставляються між абзацами,
 *    по черзі праворуч і ліворуч. Якщо в тексті все ж є {{n}}, ці фото стоять там, де вказано.
 */
export function StoryFlow({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'auto');
  return <Body html={html} open={open} />;
}
