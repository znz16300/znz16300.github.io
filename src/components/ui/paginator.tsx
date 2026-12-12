// Пагінатор для списків, що вже повністю завантажені в пам'ять (дані з таблиць — статичні JSON,
// тож гортання сторінок НЕ робить запитів до мережі, лише показує інший шматок масиву).
//
// Номер сторінки зберігається в URL (?page=3):
//  - працюють кнопки браузера «назад / вперед»;
//  - можна поділитися посиланням на конкретну сторінку;
//  - старі посилання з ?offset=3 теж відкриваються правильно.
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const PAGE_PARAM = 'page';
const LEGACY_PARAM = 'offset';

interface PaginatorProps {
  /** Залишено для сумісності зі старими викликами — не використовується */
  itemsPerPage?: number;
  /** Залишено для сумісності зі старими викликами — не використовується */
  pageItems?: unknown[];
  currentPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
  /** Куди прокрутити після переходу: CSS-селектор або 'top' (за замовчуванням) */
  scrollTo?: string;
}

const getPageNumbers = (totalPages: number, currentPage: number): (number | '…')[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages: (number | '…')[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('…');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push('…');
  pages.push(totalPages);
  return pages;
};

export function Paginator({
  currentPage,
  totalPages,
  setCurrentPage,
  scrollTo = 'top',
}: PaginatorProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlPage = Number(searchParams.get(PAGE_PARAM) ?? searchParams.get(LEGACY_PARAM)) || 1;

  // URL → стан. Спрацьовує і при кліку, і при «назад/вперед», і при відкритті посилання.
  useEffect(() => {
    // поки дані вантажаться (totalPages = 0), не обрізаємо номер сторінки
    const page = totalPages > 0 ? Math.min(Math.max(1, urlPage), totalPages) : Math.max(1, urlPage);
    if (page !== currentPage) setCurrentPage(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlPage, totalPages]);

  const goTo = (page: number) => {
    if (page === currentPage || page < 1 || page > totalPages) return;
    setSearchParams(
      prev => {
        const next = new URLSearchParams(prev);
        next.delete(LEGACY_PARAM);
        if (page === 1) next.delete(PAGE_PARAM);
        else next.set(PAGE_PARAM, String(page));
        return next;
      },
      { preventScrollReset: true },
    );
    const target = scrollTo === 'top' ? null : document.querySelector(scrollTo);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (totalPages <= 1) return null;

  const navBtn =
    'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ' +
    'bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:pointer-events-none disabled:opacity-40 ' +
    'dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700';

  return (
    <nav aria-label="Сторінки" className="mt-10 flex flex-wrap items-center justify-center gap-1">
      <button onClick={() => goTo(currentPage - 1)} disabled={currentPage === 1} className={navBtn}>
        <ChevronLeft className="h-4 w-4" aria-hidden />
        <span className="hidden sm:inline">Попередня</span>
      </button>

      {getPageNumbers(totalPages, currentPage).map((page, i) =>
        page === '…' ? (
          <span key={`gap-${i}`} className="px-2 py-2 text-gray-500 dark:text-gray-400" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={page}
            onClick={() => goTo(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={cn(
              'min-w-[2.5rem] rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              page === currentPage
                ? 'bg-brand-600 text-white shadow-sm dark:bg-brand-500 dark:text-gray-950'
                : 'border border-gray-200 bg-white text-gray-700 hover:border-brand-300 hover:text-brand-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-brand-500 dark:hover:text-brand-300',
            )}
          >
            {page}
          </button>
        ),
      )}

      <button
        onClick={() => goTo(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={navBtn}
      >
        <span className="hidden sm:inline">Наступна</span>
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}
