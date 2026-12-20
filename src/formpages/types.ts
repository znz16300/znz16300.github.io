export type VariantId = 'html' | 'carousel' | 'inline' | 'hero' | 'grid' | 'split' | 'story' | 'slideshow';

export type SheetSource = 'google' | 'sitedata';

/** Одне фото, завантажене через форму на Google Диск. */
export interface FormPhoto {
  /** ID файла на Google Диску */
  id: string;
}

/** Одна відповідь форми = одна сторінка. */
export interface FormPageData {
  title: string;
  /** Текст з форми «як є» (HTML або звичайний текст) */
  html: string;
  /** Фото в порядку завантаження (номер 1 у {{1}} — перший елемент) */
  photos: FormPhoto[];
  /** Значення стовпця «Варіант», якщо він є в таблиці */
  variant?: string;
  timestamp?: string;
}

/** Що отримує кожен варіант оформлення. */
export interface VariantProps {
  page: FormPageData;
  /** Відкрити велику карусель на фото з номером index (з 0) */
  open: (index: number) => void;
}

export interface VariantDef {
  /** Номер для ?variant=3 */
  num: number;
  label: string;
  description: string;
  /** Ширша колонка (сітка, два стовпці, слайдшоу) */
  wide?: boolean;
  Component: (props: VariantProps) => JSX.Element;
}
