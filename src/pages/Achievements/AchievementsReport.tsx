// Сторінка «Досягнення педагогів і учнів» — таблиця з відповідей Google Форми.
// Дані качаються з Google Таблиці один раз за відкриття сайту (кеш вкладки);
// свіжі — після F5 або кнопкою «Оновити дані».
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCopy, FileSpreadsheet, FileText, Paperclip, Printer, RefreshCw, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/header';
import { GridTable, Spinner, asText, type GridColumn } from '@/components/grid/GridTable';
import { cn } from '@/lib/utils';
import { buildXlsx, downloadBlob, type XlsxCell, type XlsxColumn } from '@/lib/xlsxExport';
import {
  RESULT_GROUPS,
  fmtDate,
  loadAchievements,
  resultsBreakdown,
  toTextReport,
  type Achievement,
  type AchievementsData,
  type ResultGroup,
} from './achievementsData';

const GROUP_STYLE: Record<ResultGroup, string> = {
  Перемога: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 font-semibold',
  'Призове місце': 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200 font-semibold',
  Інше: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200',
  Участь: 'bg-muted text-muted-foreground',
  Очікується: 'italic text-muted-foreground',
};

const linkify = (s: string) =>
  s.split(/(https?:\/\/[^\s,]+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-primary underline">
        посилання
      </a>
    ) : (
      part
    )
  );

const COLUMNS: GridColumn<Achievement>[] = [
  {
    key: 'date',
    title: 'Дата',
    kind: 'date',
    width: 100,
    value: (r) => r.date,
    render: (r) =>
      r.dateFix ? (
        <span className="text-amber-700 dark:text-amber-300" title={`У таблиці помилка в році: ${r.dateFix}. Виправте в Google Таблиці.`}>
          {fmtDate(r.date)} ⚠
        </span>
      ) : (
        fmtDate(r.date)
      ),
  },
  { key: 'year', title: 'Навч. рік', kind: 'cat', width: 105, value: (r) => r.year, catOrder: 'desc' },
  { key: 'teacher', title: 'Педагог', kind: 'cat', width: 190, value: (r) => r.teacher },
  {
    key: 'kind',
    title: 'Чиє',
    kind: 'cat',
    width: 95,
    tip: 'Власне досягнення педагога чи досягнення учнів',
    value: (r) => r.kind,
    render: (r) => (r.own ? '💁 Власне' : '📌 Учнів'),
  },
  { key: 'title', title: 'Назва', kind: 'text', width: 260, value: (r) => r.title, render: (r) => <span className="font-medium">{r.title}</span> },
  {
    key: 'info',
    title: 'Деталі',
    kind: 'text',
    width: 220,
    value: (r) => r.info,
    render: (r) => <span className="text-muted-foreground">{linkify(r.info)}</span>,
  },
  { key: 'category', title: 'Категорія', kind: 'cat', width: 160, hidden: true, value: (r) => r.category },
  { key: 'subject', title: 'Предмет, номінація', kind: 'cat', width: 150, value: (r) => r.subject },
  { key: 'level', title: 'Рівень', kind: 'cat', width: 130, value: (r) => r.level },
  { key: 'stage', title: 'Етап', kind: 'cat', width: 100, value: (r) => r.stage },
  { key: 'students', title: 'Учні', kind: 'text', width: 220, value: (r) => r.students },
  { key: 'classes', title: 'Клас', kind: 'cat', width: 80, hidden: true, value: (r) => r.classes },
  {
    key: 'result',
    title: 'Результат',
    kind: 'cat',
    width: 160,
    value: (r) => r.result,
    render: (r) => (
      <span className={cn('inline-block rounded px-1.5 py-0.5 text-xs', GROUP_STYLE[r.group])}>{r.result || 'очікується'}</span>
    ),
  },
  {
    key: 'group',
    title: 'Підсумок',
    kind: 'cat',
    width: 120,
    tip: 'Перемога / призове місце / участь — визначається за текстом результату',
    value: (r) => r.group,
    render: (r) => <span className={cn('inline-block rounded px-1.5 py-0.5 text-xs', GROUP_STYLE[r.group])}>{r.group}</span>,
  },
  {
    key: 'files',
    title: 'Матеріали',
    kind: 'num',
    width: 95,
    tip: 'Кількість завантажених файлів',
    value: (r) => r.files.length,
    render: (r) => (
      <span className="flex flex-wrap gap-1">
        {r.files.map((u, i) => (
          <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-primary hover:underline" title="Відкрити файл">
            <Paperclip className="h-3.5 w-3.5" />
            {r.files.length > 1 ? i + 1 : ''}
          </a>
        ))}
      </span>
    ),
  },
  { key: 'added', title: 'Внесено', kind: 'date', width: 135, hidden: true, value: (r) => r.added, render: (r) => fmtDate(r.added) },
  {
    key: 'dateFix',
    title: 'Виправлений рік',
    kind: 'cat',
    width: 150,
    hidden: true,
    tip: 'Записи, де рік у даті введено з помилкою (напр. 0026) і виправлено автоматично',
    value: (r) => r.dateFix,
  },
  { key: 'id', title: 'Рядок у таблиці', kind: 'num', width: 90, hidden: true, align: 'right', value: (r) => r.id },
];

const byDate = (a: Achievement, b: Achievement) => a.date.localeCompare(b.date) || a.id - b.id;

const exportCell = (c: GridColumn<Achievement>, r: Achievement) => {
  if (c.key === 'files') return r.files.join(' ');
  const t = asText(c.value(r));
  return c.kind === 'date' ? fmtDate(t) : t;
};

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

const btn =
  'inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-sm hover:border-primary hover:text-primary disabled:opacity-50';

export default function AchievementsReport() {
  const [data, setData] = useState<AchievementsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const [view, setView] = useState<Achievement[]>([]);
  const [cols, setCols] = useState<GridColumn<Achievement>[]>([]);

  const load = useCallback((force: boolean) => {
    setLoading(true);
    setError(null);
    loadAchievements(force)
      .then((d) => {
        setData(d);
        if (force) toast.success(`Дані оновлено: ${d.items.length} записів`);
      })
      .catch((e) => setError(e?.message || String(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    document.title = 'Досягнення педагогів і учнів';
    load(false);
  }, [load]);

  // пошук по всіх полях (кілька слів — усі мають бути)
  const hay = useMemo(() => {
    const m = new Map<number, string>();
    data?.items.forEach((r) =>
      m.set(
        r.id,
        [r.teacher, r.title, r.info, r.category, r.subject, r.level, r.stage, r.students, r.result, r.classes.join(' '), fmtDate(r.date)]
          .join(' ')
          .toLocaleLowerCase('uk')
      )
    );
    return m;
  }, [data]);
  const rows = useMemo(() => {
    const items = data?.items || [];
    const words = search.toLocaleLowerCase('uk').split(/\s+/).filter(Boolean);
    return words.length ? items.filter((r) => words.every((w) => hay.get(r.id)!.includes(w))) : items;
  }, [data, hay, search]);

  const latestYear = useMemo(
    () => (data?.items.length ? data.items.reduce((a, r) => (r.year > a ? r.year : a), '') : ''),
    [data]
  );

  const onView = useCallback((v: Achievement[], c: GridColumn<Achievement>[]) => {
    setView(v);
    setCols(c);
  }, []);

  const exportRows = () => {
    if (!selected.size) return view;
    const inView = view.filter((r) => selected.has(r.id));
    const rest = (data?.items || []).filter((r) => selected.has(r.id) && !inView.includes(r));
    return [...inView, ...rest];
  };
  const scope = selected.size ? `вибрані (${selected.size})` : `видимі (${view.length})`;

  const copyTable = async () => {
    const list = exportRows();
    const clean = (s: string) => s.replace(/[\t\r\n]+/g, ' ');
    const text = [cols.map((c) => c.title), ...list.map((r) => cols.map((c) => clean(exportCell(c, r))))]
      .map((row) => row.join('\t'))
      .join('\n');
    await copyText(text);
    toast.success(`Скопійовано ${list.length} рядків — вставте в Google Таблиці або Excel`);
  };
  const copyReport = async () => {
    const list = exportRows();
    await copyText(toTextReport(list));
    toast.success(`Звіт текстом скопійовано (${list.length} записів)`);
  };
  const downloadXlsx = () => {
    const list = exportRows();
    const toDate = (iso: string) => {
      const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/);
      return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null;
    };
    const xcols: XlsxColumn[] = cols.map((c) => ({
      title: c.title,
      width: Math.round((c.width ?? 150) / 7),
      type: c.key === 'added' ? 'datetime' : c.kind === 'date' ? 'date' : c.kind === 'num' && c.key !== 'files' ? 'number' : 'text',
    }));
    const xrows: XlsxCell[][] = list.map((r) =>
      cols.map((c): XlsxCell => {
        if (c.key === 'files') return r.files.join('\n');
        const v = c.value(r);
        if (c.kind === 'date') return toDate(asText(v));
        if (typeof v === 'number') return v;
        return asText(v);
      })
    );
    const years = Array.from(new Set(list.map((r) => r.year))).sort();
    const suffix = years.length === 1 ? years[0].replace('/', '-') : new Date().toISOString().slice(0, 10);
    downloadBlob(buildXlsx(xcols, xrows, 'Досягнення'), `Досягнення ${suffix}.xlsx`);
    toast.success(`Excel-файл: ${list.length} рядків`);
  };

  const own = view.filter((r) => r.own).length;
  const studentsView = view.filter((r) => !r.own);
  const groupCounts = RESULT_GROUPS.map((g) => [g, studentsView.filter((r) => r.group === g).length] as const).filter(([, n]) => n);
  const loadedAt = data?.loadedAt.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });

  const toolbar = (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          className="w-64 rounded-md border border-input bg-background py-1.5 pl-8 pr-7 text-sm outline-none focus:border-primary"
          placeholder="Пошук: прізвище, конкурс, учень…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setSearch('')} title="Очистити пошук">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <button className={btn} onClick={() => load(true)} disabled={loading} title="Завантажити свіжі дані з Google Таблиці">
        <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        {loading ? 'Завантаження…' : 'Оновити дані'}
      </button>
      <span className="mx-1 h-6 w-px bg-border" />
      <button className={btn} onClick={copyTable} title={`Копіювати ${scope} рядки з видимими колонками`}>
        <ClipboardCopy className="h-4 w-4" /> Таблиця
      </button>
      <button className={btn} onClick={copyReport} title={`Текстовий звіт по педагогах — ${scope} записи`}>
        <FileText className="h-4 w-4" /> Звіт текстом
      </button>
      <button className={btn} onClick={downloadXlsx} title={`Файл Excel (.xlsx) — ${scope} записи, видимі колонки`}>
        <FileSpreadsheet className="h-4 w-4" /> Excel
      </button>
      <button className={btn} onClick={() => window.print()}>
        <Printer className="h-4 w-4" /> Друк
      </button>
      {selected.size > 0 && (
        <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
          Вибрано: {selected.size}
          <button className="rounded p-0.5 hover:bg-primary/10" onClick={() => setSelected(new Set())} title="Зняти вибір">
            <X className="h-4 w-4" />
          </button>
        </span>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header title="Досягнення педагогів і учнів" description="Участь у конкурсах, олімпіадах, заходах — за відповідями Google Форми" />
      <main className="mx-auto max-w-[1700px] px-3 py-6 sm:px-6">
        {error && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <span>Не вдалося завантажити дані: {error}</span>
            <button className={btn} onClick={() => load(true)}>
              <RefreshCw className="h-4 w-4" /> Спробувати ще раз
            </button>
          </div>
        )}

        {!data && loading && (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-muted-foreground">
            <Spinner />
            <span>Завантаження даних з Google Таблиці…</span>
          </div>
        )}

        {data && (
          <>
            <GridTable
              id="achievements"
              rows={rows}
              columns={COLUMNS}
              rowKey={(r) => r.id}
              defaultFilters={latestYear ? { year: { kind: 'cat', values: [latestYear] } } : {}}
              defaultSort={{ key: 'date', dir: 1 }}
              tieBreak={byDate}
              filterStorage="session"
              selectable
              selected={selected}
              onSelectedChange={setSelected}
              onView={onView}
              toolbar={toolbar}
              busy={loading}
              emptyText="Нічого не знайдено — змініть пошук або фільтри в заголовках колонок"
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>
                Показано <b className="text-foreground">{view.length}</b> з {data.items.length}
              </span>
              <span>💁 власних: {own}</span>
              <span>📌 учнів: {studentsView.length}</span>
              {groupCounts.map(([g, n]) => (
                <span key={g} className={cn('rounded px-1.5 py-0.5 text-xs', GROUP_STYLE[g])}>
                  {g}: {n}
                </span>
              ))}
              <span className="ml-auto text-xs">Дані завантажено о {loadedAt} · оновлюються після F5 або кнопкою «Оновити дані»</span>
            </div>
            {studentsView.length > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">Результати учнів: {resultsBreakdown(studentsView) || '—'}</p>
            )}
            <p className="mt-3 text-xs text-muted-foreground print:hidden">
              Клік по назві колонки — сортування; лійка — фільтр; межа заголовка — ширина; перетягніть заголовок — порядок;
              нижня межа клітинки «№» — висота рядків; «Колонки» — що показувати. Shift + клік по галочках — діапазон.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
