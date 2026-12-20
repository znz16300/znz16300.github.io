import { loadPublicSheet } from '@/api/googleSheetCsv';
import { loadSheet } from '@/api/sheets';
import { COLUMNS, DEFAULT_SOURCE, FORM_PAGES_GID } from './config';
import { parsePhotos } from './photos';
import type { FormPageData, SheetSource } from './types';

interface Table {
  headers: string[];
  rows: string[][];
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

async function loadTable(sheetId: string, gid: string, source: SheetSource): Promise<Table> {
  if (source === 'sitedata') {
    const rows = await loadSheet<Record<string, unknown>>(sheetId);
    const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    return { headers, rows: rows.map((r) => headers.map((h) => String(r[h] ?? ''))) };
  }
  return loadPublicSheet(sheetId, gid);
}

function findCol(headers: string[], parts: string[]): number {
  const h = headers.map(norm);
  for (const part of parts) {
    const i = h.findIndex((x) => x.includes(part));
    if (i >= 0) return i;
  }
  return -1;
}

/** Усі стовпці, назва яких містить одне зі слів (напр. кілька питань «Фото…»), у порядку розташування. */
function findCols(headers: string[], parts: string[], exclude: string[] = []): number[] {
  return headers
    .map(norm)
    .flatMap((x, i) => (parts.some((p) => x.includes(p)) && !exclude.some((p) => x.includes(p)) ? [i] : []));
}

export interface GetFormPageOptions {
  sheetId: string;
  title: string;
  gid?: string;
  source?: SheetSource;
}

/**
 * Знаходить у таблиці відповідь форми з потрібною назвою сторінки.
 * Якщо відповідей з такою назвою кілька — береться НАЙНОВІША (нижній рядок),
 * тож виправлену сторінку можна просто подати у форму ще раз.
 * Повертає null, якщо такої сторінки немає.
 */
export async function getFormPage(opts: GetFormPageOptions): Promise<FormPageData | null> {
  const { sheetId, title, gid = FORM_PAGES_GID, source = DEFAULT_SOURCE } = opts;
  const { headers, rows } = await loadTable(sheetId, gid, source);

  const cTitle = findCol(headers, COLUMNS.title);
  const cText = findCol(headers, COLUMNS.text);
  const cPhotos = findCols(headers, COLUMNS.photos, COLUMNS.photosExclude);
  const cTime = findCol(headers, COLUMNS.timestamp);
  const cVariant = findCol(headers, COLUMNS.variant);
  if (cTitle < 0) throw new Error('У таблиці не знайдено стовпця з назвою сторінки');

  const wanted = norm(title);
  const matches = rows.filter((r) => norm(r[cTitle] ?? '') === wanted);
  const row = matches[matches.length - 1];
  if (!row) return null;

  return {
    title: (row[cTitle] ?? '').trim(),
    html: cText >= 0 ? (row[cText] ?? '') : '',
    photos: cPhotos
      .flatMap((c) => parsePhotos(row[c]))
      .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i),
    variant: cVariant >= 0 ? (row[cVariant] ?? '').trim() || undefined : undefined,
    timestamp: cTime >= 0 ? row[cTime] : undefined,
  };
}
