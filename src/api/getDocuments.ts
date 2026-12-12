import { DOCUMENTS_TABLE } from '@/constants';
import { RawDocument } from '@/type/rawDocument';
import { loadSheet } from './sheets';

export async function getDocuments(): Promise<RawDocument[] | null> {
  try {
    const data = await loadSheet(DOCUMENTS_TABLE);
    const filtered = Array.isArray(data)
      ? data.filter(item => item.show === '1' || item.show === 1 || item.show === true)
      : [];

    return filtered.reverse();
  } catch (error) {
    console.error('Помилка при завантаженні документа:', error);
    return null;
  }
}
