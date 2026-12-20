import type { VariantProps } from '../types';
import { Body, usePrepared } from './shared';

/** 1. Тільки HTML-текст. Фото з форми не показуються. */
export function HtmlOnly({ page, open }: VariantProps) {
  const { html } = usePrepared(page.html, page.photos, 'strip');
  return <Body html={html} open={open} />;
}
