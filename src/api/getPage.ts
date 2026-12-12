import { PageItem } from '@/type/pageItem';
import { loadSheet } from './sheets';

/** Рядки таблиці; chapter !== 'all' — лише рядки з потрібним «Розділом». Таблиця кешується (див. sheets.ts). */
export async function getPage(idSheet: string, chapter: string): Promise<PageItem[] | null> {
  try {
    const rows = await loadSheet<PageItem>(idSheet);
    return chapter !== 'all' ? rows.filter(item => item['Розділ'] === chapter) : rows;
  } catch (error) {
    console.error('Помилка при завантаженні сторінки:', error);
    return null;
  }
}
