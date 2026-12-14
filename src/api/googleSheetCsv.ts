// Завантаження ВІДКРИТОЇ (для читання за посиланням) Google Таблиці напряму з браузера.
//
// Кеш — у пам'яті вкладки: поки відвідувач ходить сторінками сайту, таблиця не
// перекачується. Свіжі дані — після перезавантаження сторінки (F5) або loadPublicSheet(..., true).

export interface SheetTable {
  headers: string[];
  rows: string[][];
  loadedAt: Date;
}

const cache = new Map<string, Promise<SheetTable>>();

const exportUrl = (id: string, gid: string) =>
  `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`;
// Запасний шлях (інший сервер Google). Не завжди передає змішані типи в стовпці, тому — лише запасний.
const gvizUrl = (id: string, gid: string) =>
  `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&gid=${gid}`;

async function fetchCsv(url: string): Promise<string> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  // Закрита таблиця повертає сторінку входу Google замість CSV
  if (/^\s*<(!doctype|html)/i.test(text)) throw new Error('Таблиця недоступна для читання за посиланням');
  return text;
}

/** Таблицю з рядками й стовпцями; перший рядок — заголовки. */
export function loadPublicSheet(id: string, gid = '0', force = false): Promise<SheetTable> {
  const key = `${id}#${gid}`;
  if (!force && cache.has(key)) return cache.get(key)!;

  const request = fetchCsv(exportUrl(id, gid))
    .catch(() => fetchCsv(gvizUrl(id, gid)))
    .then((text) => {
      const all = parseCsv(text);
      const headers = (all.shift() || []).map((h) => h.trim());
      const rows = all.filter((r) => r.some((c) => c.trim() !== ''));
      return { headers, rows, loadedAt: new Date() };
    });
  cache.set(key, request);
  request.catch(() => cache.delete(key)); // помилка — наступний виклик спробує знову
  return request;
}

/** CSV за RFC 4180: лапки, "" всередині лапок, переноси рядків у клітинках. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const s = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
