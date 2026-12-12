import { SERVER_2 } from '@/constants';
import { loadSheet } from './sheets';
import { parseDate } from '@/lib/utils';
import { DataObject, TrainingItem } from '@/type/kursi';
import { PageItem } from '@/type/pageItem';
import { http } from '@/api/http';

const tableNews = {
  tableName: '1W6zD4eXSqCFW2iObVuNUyjj_hyS1aPi_tWe7Ce8dxWU',
  sheetName: 'Відповіді форми (1)',
  // tableName: process.env.GOOGLESHEETS_TABLE_COURSES as string,
  // sheetName: process.env.GOOGLESHEETS_TABLE_COURSES_SHEET as string
};

// Кеш ЗАПИТУ (а не результату): Kursi.tsx одночасно викликає getKursiFromServ для списку
// і для модального вікна — раніше обидва бачили порожній кеш і робили два однакові запити.
const kursiRequests = new Map<string, Promise<PageItem[]>>();

function loadKursiFromServ(idSheet: string): Promise<PageItem[]> {
  let request = kursiRequests.get(idSheet);
  if (!request) {
    request = http
      .get(`${SERVER_2}getdata/${idSheet}/${tableNews.sheetName}/A1:Q10000`)
      .then(({ data }) =>
        (Array.isArray(data) ? [...data] : []).sort((a: TrainingItem, b: TrainingItem) => {
          const dateA = parseDate(a['Дата видачі документа'] || '');
          const dateB = parseDate(b['Дата видачі документа'] || '');
          return dateB - dateA; // За спаданням
        }),
      );
    kursiRequests.set(idSheet, request);
    request.catch(() => kursiRequests.delete(idSheet));
  }
  return request;
}

/** Скинути кеш (напр. після додавання нового курсу), щоб наступний виклик узяв свіжі дані. */
export const invalidateKursi = (idSheet?: string) =>
  idSheet ? kursiRequests.delete(idSheet) : kursiRequests.clear();

export async function getKursiFromServ(
  idSheet: string,
  teacher: string,
): Promise<{ data: PageItem[]; all: string[] } | null> {
  let allData: PageItem[];
  try {
    allData = await loadKursiFromServ(idSheet);
  } catch (error) {
    console.error('Помилка при завантаженні курсів:', error);
    return null;
  }

  // Усі унікальні працівники
  const all = Array.from(
    new Set(
      allData
        .map(item => item['Працівник, який пройшов курсову підготовку'])
        .filter(name => name && name.length > 2),
    ),
  ).sort((a, b) => a.localeCompare(b, 'uk', { sensitivity: 'base' }));

  // Фільтрація по вчителю, якщо задано
  const data =
    teacher && teacher !== 'all'
      ? allData.filter(item => item['Працівник, який пройшов курсову підготовку'] === teacher)
      : allData.filter(item => item['Працівник, який пройшов курсову підготовку'].length > 2);

  return { data, all };
}

export async function getKursi(
  idSheet: string,
  teacher: string,
): Promise<{ data: PageItem[]; all: string[] } | null> {
  try {
    const rows = await loadSheet(idSheet);
    // копія: кешований масив не змінюємо
    const allData = [...rows].sort((a: TrainingItem, b: TrainingItem) => {
      const parseDate = (dateStr: string): number => {
        if (!dateStr) return 0;
        const [day, month, year] = dateStr.split('.').map(Number);
        return new Date(year, month - 1, day).getTime(); // JS: місяці з 0
      };

      const dateA = parseDate(a['Дата видачі документа'] || '');
      const dateB = parseDate(b['Дата видачі документа'] || '');

      return dateB - dateA; // За спаданням дат
    });
    const all = Array.from(
      new Set(
        allData
          .map((item: PageItem) => item['Працівник, який пройшов курсову підготовку'])
          .filter((name: string) => name && name.length > 2),
      ),
    ).sort((a: string, b: string) => a.localeCompare(b, 'uk', { sensitivity: 'base' })) as string[];
    const data =
      teacher !== '' && teacher !== 'all'
        ? allData.filter(
            (item: PageItem) => item['Працівник, який пройшов курсову підготовку'] === teacher,
          )
        : allData.filter(
            (item: PageItem) => item['Працівник, який пройшов курсову підготовку'].length > 2,
          );

    return { all: all, data: data };
  } catch (error) {
    console.error('Помилка при завантаженні новин:', error);
    return null;
  }
}
