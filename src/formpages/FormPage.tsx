import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '@/components/header';
import { cn } from '@/lib/utils';
import { DEFAULT_SOURCE, DEFAULT_VARIANT, FORM_PAGES_GID, FORM_PAGES_TABLE } from './config';
import { PhotoModal } from './components/PhotoModal';
import { useFormPage } from './useFormPage';
import { resolveVariant, VARIANTS } from './variants';
import type { SheetSource, VariantId } from './types';

export interface FormPageProps {
  /** Назва сторінки (як у формі). За замовчуванням — з адреси: ?title=… */
  title?: string;
  /** Варіант: id ('inline') або номер (3). Пріоритет: проп → ?variant= → стовпець «Варіант» → DEFAULT_VARIANT */
  variant?: VariantId | string | number;
  /** ID таблиці. За замовчуванням — ?sheet=… або FORM_PAGES_TABLE */
  sheetId?: string;
  gid?: string;
  source?: SheetSource;
}

const Note = ({ children }: { children: React.ReactNode }) => (
  <p className="py-16 text-center text-gray-600 dark:text-gray-300">{children}</p>
);

/**
 * Сторінка, що будується з відповіді Google Форми.
 *   /fpage?title=Наші перемоги&variant=3
 *   <FormPage title="Наші перемоги" variant="hero" />
 */
export function FormPage(props: FormPageProps) {
  const [params] = useSearchParams();
  const title = props.title ?? params.get('title') ?? '';
  const sheetId = props.sheetId ?? params.get('sheet') ?? FORM_PAGES_TABLE;
  const gid = props.gid ?? params.get('gid') ?? FORM_PAGES_GID;
  const source = props.source ?? ((params.get('source') as SheetSource | null) || DEFAULT_SOURCE);

  const state = useFormPage({ sheetId, title, gid, source });
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);

  const configured = sheetId && sheetId !== 'PUT_YOUR_SHEET_ID_HERE';
  const page = state.status === 'ready' ? state.page : null;
  const variantId = resolveVariant(props.variant ?? params.get('variant') ?? page?.variant, resolveVariant(DEFAULT_VARIANT));
  const { Component, wide } = VARIANTS[variantId];

  let body: React.ReactNode;
  if (!title) body = <Note>Не вказано назву сторінки (параметр title).</Note>;
  else if (!configured) body = <Note>Не вказано таблицю: задайте FORM_PAGES_TABLE у src/formpages/config.ts або параметр ?sheet=…</Note>;
  else if (state.status === 'loading') body = <Note>Завантаження…</Note>;
  else if (state.status === 'error') body = <Note>Не вдалося завантажити сторінку: {state.message}. Перевірте, що таблиця відкрита для читання за посиланням.</Note>;
  else if (state.status === 'notfound')
    body = (
      <Note>
        Сторінку «{title}» не знайдено. <Link to="/" className="text-brand-600 underline">На головну</Link>
      </Note>
    );
  else if (page)
    body = (
      <>
        <Component page={page} open={setPhotoIndex} />
        <PhotoModal photos={page.photos} index={photoIndex} onIndexChange={setPhotoIndex} title={page.title} />
      </>
    );

  return (
    <div className="min-h-screen bg-white dark:bg-gray-600">
      <Header
        title={page?.title || title || 'Сторінка'}
        description=""
        className="bg-brand2-600 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 py-8 text-white dark:from-gray-900 dark:via-gray-900 dark:to-gray-900"
      />
      <main className={cn('mx-auto px-4 py-8 sm:px-6 lg:px-8', wide ? 'max-w-6xl' : 'max-w-4xl')}>{body}</main>
    </div>
  );
}

export default FormPage;
