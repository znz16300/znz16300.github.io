import type { FormPhoto } from './types';

// У клітинці Google Таблиці файли, завантажені через форму, виглядають так:
//   https://drive.google.com/open?id=AAA, https://drive.google.com/open?id=BBB
// (порядок — як у відвідувача при завантаженні).
const DRIVE_ID = /(?:[?&]id=|\/d\/)([-\w]{20,})/g;

export function parsePhotos(cell: string | undefined): FormPhoto[] {
  const text = cell ?? '';
  const ids: string[] = [];
  for (const m of text.matchAll(DRIVE_ID)) if (!ids.includes(m[1])) ids.push(m[1]);
  if (!ids.length) {
    // запасний випадок: у клітинці просто ID через кому
    for (const t of text.split(/[\s,;]+/)) if (/^[-\w]{25,}$/.test(t) && !ids.includes(t)) ids.push(t);
  }
  return ids.map((id) => ({ id }));
}

/** Основне посилання для <img>: LazyImage сам замінить його на зменшену версію потрібної ширини. */
export const photoSrc = (p: FormPhoto) => `https://drive.google.com/uc?export=view&id=${p.id}`;
/** Запасне посилання, якщо основне не відкрилось. */
export const photoFallback = (p: FormPhoto, width = 1000) =>
  `https://drive.google.com/thumbnail?id=${p.id}&sz=w${width}`;
/** Пряме посилання на зображення потрібної ширини (для HTML-вставок). */
export const photoLh3 = (p: FormPhoto, width = 1000) => `https://lh3.googleusercontent.com/d/${p.id}=w${width}`;
/** Сторінка файла на Диску (кнопка «Оригінал»). */
export const photoOriginal = (p: FormPhoto) => `https://drive.google.com/file/d/${p.id}/view`;
