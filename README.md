# Сайт Куликівського ліцею

React 18 + Vite + TypeScript + Tailwind (shadcn/ui). Хостинг — GitHub Pages.

```sh
npm i
npm run dev            # http://localhost:8080
npm run theme:preview  # порівняння палітр: http://localhost:8080/theme-preview
npm run typecheck      # перевірка типів
npm run lint
npm run deploy         # typecheck → build → 404.html → gh-pages
```

## Тема оформлення

Усе — у `src/theme/`. Детально: [src/theme/README.md](src/theme/README.md).

- **Обрати палітру перед деплоєм:** `palette` у `src/theme/theme.config.ts`
  (`classic`, `ocean`, `forest`, `ukraine`, `violet`), або без правки файлу:
  `VITE_THEME_PALETTE=forest npm run deploy`.
- Режим за замовчуванням (`light` / `dark` / `system`), перемикач у футері, тема кіоску — там само.

## Структура

```
src/
  App.tsx, main.tsx, routes.tsx   — провайдери та всі маршрути (кожна сторінка вантажиться окремо)
  constants.ts                    — адреси серверів, ID таблиць, publicUrl()
  theme/                          — палітри, ThemeProvider, перемикач, /theme-preview
  api/                            — запити до даних: sheets.ts (таблиці з кешем), http.ts (fetch)
  components/                     — спільні компоненти (Navbar, Footer, header, ui/ — shadcn)
  pages/
    Index, News, Announce, ...    — сторінки сайту
    Schedule/                     — розклад, заміни, ПЗ (XML розкладу — public/data/timetable.xml)
    Kiosk/                        — сенсорний кіоск
      kiosk_data.tsx              — меню кіоску
      psycho-media.json           — пам'ятки й відео психологічної служби
      kulikivka-data.json         — розділи «Громада» та «Цікаві факти»
  games/  physics/  fun/          — розділи кіоску з автоматичним реєстром (див. README у кожному)
public/
  data/timetable.xml              — експорт aSc Timetables (замініть файл, щоб оновити розклад)
  assets/                         — зображення, відео, json
```

## Дані та пагінація

- Таблиці з `sitedata` вантажаться через `loadSheet(id)` (`src/api/sheets.ts`): один запит на таблицю,
  кеш у пам'яті на 10 хв, спільний для всіх сторінок. Повернений масив не змінювати на місці.
- Пагінація — у браузері (`components/ui/paginator.tsx`), без запитів до мережі. Номер сторінки в URL: `?page=3`.
- Фото — через `<LazyImage src=… size={640}>` (`components/common/LazyImage.tsx`): ліниве завантаження
  і зменшена копія для посилань Google Drive.

## Як додати…

- **Пам'ятку чи відео психолога** — об'єкт у `src/pages/Kiosk/psycho-media.json` + файл у `public/assets/…/kiosk/`.
- **Сторінку громади / факти** — розділ у `kulikivka-data.json` + рядок у `gromadaRoutes` в `routes.tsx`.
- **Гру / сторінку фізики / квіз** — нова папка за інструкцією в `src/games|physics|fun/README.md`, маршрути не чіпати.
- **Нову сторінку сайту** — `const X = lazy(() => import('./pages/X'))` і `<Route>` у `routes.tsx`.

## Таблиці (GridTable) і відкриті Google Таблиці

- `components/grid/GridTable.tsx` — таблиця за правилом «КУРС-Розклад»: сортування кліком по заголовку, лійка-фільтр
  (категорії з кількостями, текст, дати / числа від–до), ширина й порядок колонок перетягуванням, висота рядків —
  нижня межа клітинки «№», меню «Колонки», галочки рядків. Вигляд — у localStorage `grid.<id>`;
  фільтри — там само або лише на сесію (`filterStorage="session"`).
- `api/googleSheetCsv.ts` — `loadPublicSheet(id, gid, force)`: таблиця, відкрита для перегляду за посиланням,
  качається прямо з браузера (CSV), кеш — до перезавантаження сторінки.
- `/achievements-report` — досягнення педагогів і учнів з відповідей форми (`pages/Achievements/`).
