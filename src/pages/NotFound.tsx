import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getInitialUrl } from '@/lib/initialUrl';
import { PageLoader } from '@/components/common/PageLoader';

/**
 * Сторінка 404.
 *
 * На znz16300.github.io поруч із цим сайтом живуть інші репозиторії (/career/, /sitedata/…).
 * Маршрутизатор React про них не знає, тому при переході всередині сайту на таку адресу
 * він потрапляє сюди. У цьому випадку один раз повністю завантажуємо адресу з сервера:
 *  • якщо там інший сайт — він і відкриється;
 *  • якщо там нічого немає — GitHub Pages поверне наш 404.html, застосунок відкриється
 *    саме з цієї адреси (getInitialUrl() збігатиметься) і покаже звичайну сторінку 404.
 */
const NotFound = () => {
  const location = useLocation();
  const current = location.pathname + location.search;
  const openedInsideApp = current !== getInitialUrl();

  useEffect(() => {
    if (openedInsideApp) {
      window.location.replace(window.location.href);
    } else {
      console.warn('404: сторінку не знайдено:', location.pathname);
    }
  }, [openedInsideApp, location.pathname]);

  if (openedInsideApp) return <PageLoader />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 dark:bg-gray-950">
      <div className="text-center">
        <h1 className="mb-4 text-5xl font-bold text-gray-900 dark:text-gray-100">404</h1>
        <p className="mb-6 text-xl text-gray-600 dark:text-gray-400">Сторінку не знайдено</p>
        <Link
          to="/"
          className="rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white transition hover:bg-brand-700 dark:bg-brand-500 dark:text-gray-950 dark:hover:bg-brand-400"
        >
          На головну
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
