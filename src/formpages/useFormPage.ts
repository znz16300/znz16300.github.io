import { useEffect, useState } from 'react';
import { getFormPage, type GetFormPageOptions } from './getFormPage';
import type { FormPageData } from './types';

export type FormPageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'notfound' }
  | { status: 'ready'; page: FormPageData };

export function useFormPage({ sheetId, title, gid, source }: GetFormPageOptions): FormPageState {
  const [state, setState] = useState<FormPageState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    getFormPage({ sheetId, title, gid, source })
      .then((page) => !cancelled && setState(page ? { status: 'ready', page } : { status: 'notfound' }))
      .catch((e) => !cancelled && setState({ status: 'error', message: e?.message || 'Не вдалося завантажити' }));
    return () => {
      cancelled = true;
    };
  }, [sheetId, title, gid, source]);

  return state;
}
