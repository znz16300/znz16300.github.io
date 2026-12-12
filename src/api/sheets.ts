// Єдине місце завантаження таблиць з репозиторію sitedata (статичні JSON на GitHub Pages).
//
// Кожна таблиця качається ОДИН раз і зберігається в пам'яті на CACHE_TTL:
//  - перехід між розділами (Page.tsx ?titlePages=…) — без нових запитів;
//  - пошук по 5 таблицях — запити лише при першому пошуку;
//  - одночасні виклики з різних компонентів отримують ту саму відповідь (кешується сам запит).
//
// ВАЖЛИВО: повернений масив спільний — не змінюйте його на місці (sort/reverse/splice).
// Робіть копію: [...rows].sort(...)
import { sitedataUrl } from '@/constants';
import { http } from './http';

const CACHE_TTL = 10 * 60 * 1000; // 10 хв — потім при наступному зверненні дані оновляться

const cache = new Map<string, { at: number; request: Promise<unknown[]> }>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- рядки таблиць без схеми
export function loadSheet<T = any>(sheetId: string): Promise<T[]> {
  const hit = cache.get(sheetId);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.request as Promise<T[]>;

  const request = http
    .get<T[]>(sitedataUrl(sheetId))
    .then(({ data }) => (Array.isArray(data) ? data : []));
  cache.set(sheetId, { at: Date.now(), request });
  request.catch(() => cache.delete(sheetId)); // помилка мережі — наступний виклик спробує знову
  return request;
}

/** Підвантажити таблицю заздалегідь (напр. при наведенні на пункт меню). */
export const prefetchSheet = (sheetId: string) => void loadSheet(sheetId).catch(() => {});
