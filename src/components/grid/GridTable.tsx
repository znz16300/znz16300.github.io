// ============================================================
//  GridTable — таблиця за правилом проєкту «КУРС-Розклад»:
//   • сортування — клік по назві колонки (↑ → ↓ → без сортування);
//   • лійка в заголовку — фільтр колонки: категорії (галочки зі значеннями й кількостями,
//     рахованими з урахуванням інших фільтрів; «усе відмічено» = без фільтра), текст «містить»,
//     дати / числа «від–до»;
//   • ширина колонки — перетягуванням правої межі заголовка (подвійний клік — як було);
//   • порядок колонок — перетягуванням заголовка;
//   • висота рядків — перетягуванням нижньої межі клітинки «№» (подвійний клік — авто);
//   • видимість колонок — меню «Колонки»;
//   • галочки рядків (Shift — діапазон), у заголовку — усі видимі;
//   • усе зберігається в localStorage (grid.<id>).
// ============================================================
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Columns3, Filter, RotateCcw, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type GridValue = string | number | string[] | null | undefined;
export type FilterKind = 'cat' | 'text' | 'date' | 'num';

export interface GridColumn<T> {
  key: string;
  title: string;
  /** Тип фільтра в заголовку; без нього лійки немає */
  kind?: FilterKind;
  /** Значення для сортування, фільтра й експорту. Масив — кілька значень (напр. класи) */
  value: (row: T) => GridValue;
  render?: (row: T) => ReactNode;
  width?: number;
  /** Прихована за замовчуванням (вмикається в меню «Колонки») */
  hidden?: boolean;
  align?: 'left' | 'center' | 'right';
  tip?: string;
  /** Порядок значень у фільтрі-категорії (за замовчуванням — за абеткою) */
  catOrder?: 'asc' | 'desc';
}

export type GridFilter =
  | { kind: 'cat'; values: string[] }
  | { kind: 'text'; q: string }
  | { kind: 'range'; from?: string; to?: string };

export interface GridSort {
  key: string;
  dir: 1 | -1;
}

interface Saved {
  v: 1;
  w: Record<string, number>;
  order: string[];
  vis: Record<string, boolean>;
  sort: GridSort | null;
  filters: Record<string, GridFilter>;
  rowH: number | null;
}

interface Props<T> {
  /** Ключ для збереження вигляду в localStorage */
  id: string;
  rows: T[];
  columns: GridColumn<T>[];
  rowKey: (row: T) => string | number;
  defaultFilters?: Record<string, GridFilter>;
  defaultSort?: GridSort | null;
  /** Порядок рядків з однаковим значенням колонки сортування (напр. за датою) */
  tieBreak?: (a: T, b: T) => number;
  selectable?: boolean;
  selected?: Set<string | number>;
  onSelectedChange?: (s: Set<string | number>) => void;
  /** Видимі рядки (після фільтрів і сортування) і видимі колонки в порядку екрана */
  onView?: (rows: T[], cols: GridColumn<T>[]) => void;
  /** Елементи панелі зліва від «Колонки» */
  toolbar?: ReactNode;
  /** Де зберігати фільтри й сортування: 'local' — назавжди, 'session' — до закриття вкладки.
   *  Ширина, порядок і видимість колонок завжди зберігаються назавжди. */
  filterStorage?: 'local' | 'session';
  /** Напівпрозора заставка зі спінером поверх таблиці */
  busy?: boolean;
  emptyText?: string;
  className?: string;
}

export const EMPTY = '(порожньо)';
const collator = new Intl.Collator('uk', { numeric: true, sensitivity: 'base' });
const lc = (s: string) => s.toLocaleLowerCase('uk');
export const asList = (v: GridValue): string[] =>
  Array.isArray(v) ? (v.length ? v.map(String) : ['']) : [v == null ? '' : String(v)];
export const asText = (v: GridValue): string => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v));

const readJson = (store: Storage, key: string) => {
  try {
    return JSON.parse(store.getItem(key) || 'null');
  } catch {
    return null; // пошкоджений запис — беремо типовий вигляд
  }
};
const writeJson = (store: Storage, key: string, v: unknown) => {
  try {
    store.setItem(key, JSON.stringify(v));
  } catch {
    /* приватний режим / переповнене сховище */
  }
};

function loadSaved(key: string, defFilters: Record<string, GridFilter>, defSort: GridSort | null, session: boolean): Saved {
  const base: Saved = { v: 1, w: {}, order: [], vis: {}, sort: defSort, filters: defFilters, rowH: null };
  const s = readJson(localStorage, key);
  const res = s && s.v === 1 ? { ...base, ...s } : base;
  if (session) {
    const f = readJson(sessionStorage, key + '.filters');
    res.filters = f?.filters ?? defFilters;
    res.sort = f ? f.sort : defSort;
  }
  return res;
}

function makeMatcher<T>(col: GridColumn<T>, f: GridFilter): ((r: T) => boolean) | null {
  if (f.kind === 'cat') {
    const set = new Set(f.values);
    return (r) => asList(col.value(r)).some((x) => set.has(x));
  }
  if (f.kind === 'text') {
    const words = lc(f.q.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    return (r) => {
      const t = lc(asText(col.value(r)));
      return words.every((w) => t.includes(w));
    };
  }
  const { from, to } = f;
  if (!from && !to) return null;
  if (col.kind === 'num') {
    const a = from ? Number(from) : -Infinity;
    const b = to ? Number(to) : Infinity;
    return (r) => {
      const n = Number(asText(col.value(r)));
      return !isNaN(n) && n >= a && n <= b;
    };
  }
  return (r) => {
    const t = asText(col.value(r));
    return !!t && (!from || t >= from) && (!to || t <= to);
  };
}

export function GridTable<T>(props: Props<T>) {
  const { id, rows, columns, rowKey, selectable, selected, onSelectedChange, onView } = props;
  const storeKey = `grid.${id}`;
  const defFilters = props.defaultFilters || {};
  const defSort = props.defaultSort ?? null;
  const session = props.filterStorage === 'session';
  const [st, setSt] = useState<Saved>(() => loadSaved(storeKey, defFilters, defSort, session));

  // збереження одразу (невеликий JSON — запис миттєвий; із затримкою зміни губилися при швидкому переході)
  useEffect(() => {
    if (session) {
      const { filters, sort, ...layout } = st;
      writeJson(localStorage, storeKey, layout);
      writeJson(sessionStorage, storeKey + '.filters', { filters, sort });
    } else writeJson(localStorage, storeKey, st);
  }, [st, storeKey, session]);

  const colMap = useMemo(() => new Map(columns.map((c) => [c.key, c])), [columns]);
  const order = useMemo(() => {
    const o = st.order.filter((k) => colMap.has(k));
    columns.forEach((c) => !o.includes(c.key) && o.push(c.key));
    return o;
  }, [st.order, columns, colMap]);
  const isVisible = (c: GridColumn<T>) => st.vis[c.key] ?? !c.hidden;
  const visCols = order.map((k) => colMap.get(k)!).filter(isVisible);
  const widthOf = (c: GridColumn<T>) => st.w[c.key] ?? c.width ?? 150;

  // ---------- фільтри ----------
  const matchers = useMemo(() => {
    const m = new Map<string, (r: T) => boolean>();
    Object.entries(st.filters).forEach(([k, f]) => {
      const col = colMap.get(k);
      const fn = col && makeMatcher(col, f);
      if (fn) m.set(k, fn);
    });
    return m;
  }, [st.filters, colMap]);

  const filtered = useMemo(() => {
    const fns = Array.from(matchers.values());
    return fns.length ? rows.filter((r) => fns.every((fn) => fn(r))) : rows;
  }, [rows, matchers]);

  /** Кількості значень колонки серед рядків, що проходять УСІ ІНШІ фільтри */
  const countsFor = (key: string) => {
    const col = colMap.get(key)!;
    const fns = Array.from(matchers.entries())
      .filter(([k]) => k !== key)
      .map(([, fn]) => fn);
    const counts = new Map<string, number>();
    rows.forEach((r) => {
      if (!fns.every((fn) => fn(r))) return;
      new Set(asList(col.value(r))).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
    });
    return counts;
  };

  // ---------- сортування ----------
  const view = useMemo(() => {
    const s = st.sort && colMap.get(st.sort.key);
    if (!s) return filtered;
    const dir = st.sort!.dir;
    const tie = props.tieBreak;
    const keyed = filtered.map((r) => {
      const v = s.value(r);
      return { r, v: typeof v === 'number' ? v : asText(v) };
    });
    keyed.sort((a, b) => {
      const ea = a.v === '' || a.v == null;
      const eb = b.v === '' || b.v == null;
      if (ea || eb) return ea === eb ? (tie ? tie(a.r, b.r) : 0) : ea ? 1 : -1; // порожні — завжди внизу
      const c =
        typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : collator.compare(String(a.v), String(b.v));
      return c * dir || (tie ? tie(a.r, b.r) : 0);
    });
    return keyed.map((x) => x.r);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tieBreak — стабільна функція сторінки
  }, [filtered, st.sort, colMap]);

  const visKey = visCols.map((c) => c.key).join('|');
  useEffect(() => {
    onView?.(view, visCols);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- visCols порівнюємо за ключами
  }, [view, visKey]);

  const setFilter = (key: string, f: GridFilter | null) =>
    setSt((s) => {
      const filters = { ...s.filters };
      if (f) filters[key] = f;
      else delete filters[key];
      return { ...s, filters };
    });
  const setSort = (key: string, dir: 1 | -1 | null) => setSt((s) => ({ ...s, sort: dir ? { key, dir } : null }));
  const cycleSort = (key: string) => {
    const cur = st.sort?.key === key ? st.sort.dir : null;
    setSort(key, cur === null ? 1 : cur === 1 ? -1 : null);
  };

  // ---------- ширина, висота, порядок ----------
  const drag = useRef<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const startResize = (e: React.MouseEvent, col: GridColumn<T>) => {
    e.preventDefault(); // не дає почати перетягування заголовка
    e.stopPropagation();
    const x0 = e.clientX;
    const w0 = widthOf(col);
    const move = (ev: MouseEvent) =>
      setSt((s) => ({ ...s, w: { ...s.w, [col.key]: Math.max(48, Math.round(w0 + ev.clientX - x0)) } }));
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      document.body.style.cursor = '';
    };
    document.body.style.cursor = 'col-resize';
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };
  const resetWidth = (key: string) =>
    setSt((s) => {
      const w = { ...s.w };
      delete w[key];
      return { ...s, w };
    });

  const startRowResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const tr = (e.currentTarget as HTMLElement).closest('tr')!;
    const y0 = e.clientY;
    const h0 = st.rowH ?? tr.offsetHeight;
    const move = (ev: MouseEvent) => setSt((s) => ({ ...s, rowH: Math.max(26, Math.round(h0 + ev.clientY - y0)) }));
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      document.body.style.cursor = '';
    };
    document.body.style.cursor = 'row-resize';
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  const dropOn = (target: string) => {
    const from = drag.current;
    drag.current = null;
    setDragOver(null);
    if (!from || from === target) return;
    const o = order.filter((k) => k !== from);
    o.splice(o.indexOf(target), 0, from);
    setSt((s) => ({ ...s, order: o }));
  };

  // ---------- вибір рядків ----------
  const lastIdx = useRef<number | null>(null);
  const toggleRow = (i: number, shift: boolean) => {
    if (!selected || !onSelectedChange) return;
    const next = new Set(selected);
    const k = rowKey(view[i]);
    const on = !next.has(k);
    if (shift && lastIdx.current != null) {
      const [a, b] = [Math.min(lastIdx.current, i), Math.max(lastIdx.current, i)];
      for (let j = a; j <= b; j++) {
        const kj = rowKey(view[j]);
        if (on) next.add(kj);
        else next.delete(kj);
      }
    } else if (on) next.add(k);
    else next.delete(k);
    lastIdx.current = i;
    onSelectedChange(next);
  };
  const selInView = selected ? view.filter((r) => selected.has(rowKey(r))).length : 0;
  const toggleAll = () => {
    if (!selected || !onSelectedChange) return;
    const next = new Set(selected);
    const all = selInView === view.length && view.length > 0;
    view.forEach((r) => (all ? next.delete(rowKey(r)) : next.add(rowKey(r))));
    onSelectedChange(next);
  };

  const activeFilters = Object.keys(st.filters).filter((k) => matchers.has(k));
  const resetFilters = () => setSt((s) => ({ ...s, filters: defFilters, sort: defSort }));
  const resetLayout = () => setSt((s) => ({ ...s, w: {}, order: [], vis: {}, rowH: null }));
  const totalW = visCols.reduce((a, c) => a + widthOf(c), 0) + 48 + (selectable ? 34 : 0);
  const cellBox = st.rowH ? { maxHeight: st.rowH - 10, overflow: 'hidden' as const } : undefined;

  return (
    <div className={props.className}>
      <div className="mb-2 flex flex-wrap items-center gap-2 print:hidden">
        {props.toolbar}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {activeFilters.map((k) => (
            <FilterChip key={k} col={colMap.get(k)!} f={st.filters[k]} onClear={() => setFilter(k, null)} />
          ))}
          {(activeFilters.length > 0 || JSON.stringify(st.filters) !== JSON.stringify(defFilters)) && (
            <button className={btn} onClick={resetFilters} title="Повернути типові фільтри й сортування">
              <RotateCcw className="h-4 w-4" /> Скинути фільтри
            </button>
          )}
          <ColumnsMenu
            order={order}
            colMap={colMap}
            isVisible={isVisible}
            onToggle={(k, v) => setSt((s) => ({ ...s, vis: { ...s.vis, [k]: v } }))}
            onAll={() => setSt((s) => ({ ...s, vis: Object.fromEntries(columns.map((c) => [c.key, true])) }))}
            onReset={resetLayout}
          />
        </div>
      </div>

      <div className="relative max-h-[75vh] overflow-auto rounded-lg border border-border bg-card print:max-h-none print:overflow-visible">
        <table className="border-separate border-spacing-0 text-sm" style={{ tableLayout: 'fixed', width: totalW }}>
          <colgroup>
            {selectable && <col style={{ width: 34 }} />}
            <col style={{ width: 48 }} />
            {visCols.map((c) => (
              <col key={c.key} style={{ width: widthOf(c) }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-10">
            <tr>
              {selectable && (
                <th className={thCls}>
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-[rgb(var(--primary))]"
                    checked={view.length > 0 && selInView === view.length}
                    ref={(el) => el && (el.indeterminate = selInView > 0 && selInView < view.length)}
                    onChange={toggleAll}
                    aria-label="Вибрати всі видимі рядки"
                  />
                </th>
              )}
              <th className={cn(thCls, 'text-center')}>№</th>
              {visCols.map((c) => {
                const sorted = st.sort?.key === c.key ? st.sort.dir : null;
                return (
                  <th
                    key={c.key}
                    draggable
                    onDragStart={(e) => {
                      drag.current = c.key;
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', c.key);
                    }}
                    onDragOver={(e) => {
                      if (!drag.current) return;
                      e.preventDefault();
                      setDragOver(c.key);
                    }}
                    onDragLeave={() => setDragOver((d) => (d === c.key ? null : d))}
                    onDrop={(e) => {
                      e.preventDefault();
                      dropOn(c.key);
                    }}
                    onDragEnd={() => {
                      drag.current = null;
                      setDragOver(null);
                    }}
                    className={cn(thCls, 'group relative', dragOver === c.key && 'shadow-[inset_3px_0_0_rgb(var(--primary))]')}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        className="flex min-w-0 flex-1 items-center gap-1 text-left font-semibold hover:text-primary"
                        onClick={() => cycleSort(c.key)}
                        title={(c.tip || c.title) + ' — клік: сортування; перетягніть, щоб перемістити колонку'}
                      >
                        <span className="truncate">{c.title}</span>
                        {sorted === 1 && <ArrowUp className="h-3.5 w-3.5 shrink-0 text-primary" />}
                        {sorted === -1 && <ArrowDown className="h-3.5 w-3.5 shrink-0 text-primary" />}
                      </button>
                      {c.kind && (
                        <ColumnFilter
                          col={c}
                          filter={st.filters[c.key]}
                          active={matchers.has(c.key)}
                          countsFor={() => countsFor(c.key)}
                          onChange={(f) => setFilter(c.key, f)}
                          sort={sorted}
                          onSort={(d) => setSort(c.key, d)}
                        />
                      )}
                    </div>
                    <span
                      className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-primary/40"
                      onMouseDown={(e) => startResize(e, c)}
                      onDoubleClick={() => resetWidth(c.key)}
                      title="Перетягніть, щоб змінити ширину; подвійний клік — типова"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {view.map((r, i) => {
              const k = rowKey(r);
              const sel = !!selected?.has(k);
              return (
                <tr
                  key={k}
                  className={cn('align-top', sel ? 'bg-primary/10' : i % 2 ? 'bg-muted/30' : '', 'hover:bg-accent')}
                  style={st.rowH ? { height: st.rowH } : undefined}
                >
                  {selectable && (
                    <td className={tdCls}>
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 cursor-pointer accent-[rgb(var(--primary))]"
                        checked={sel}
                        onChange={() => {}}
                        onClick={(e) => toggleRow(i, e.shiftKey)}
                        aria-label="Вибрати рядок"
                      />
                    </td>
                  )}
                  <td className={cn(tdCls, 'relative text-center text-xs text-muted-foreground')}>
                    {i + 1}
                    <span
                      className="absolute bottom-0 left-0 h-1.5 w-full cursor-row-resize hover:bg-primary/40"
                      onMouseDown={startRowResize}
                      onDoubleClick={() => setSt((s) => ({ ...s, rowH: null }))}
                      title="Перетягніть, щоб змінити висоту рядків; подвійний клік — авто"
                    />
                  </td>
                  {visCols.map((c) => (
                    <td key={c.key} className={tdCls} style={{ textAlign: c.align }}>
                      <div style={cellBox} className="break-words">
                        {c.render ? c.render(r) : asText(c.value(r))}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!view.length && (
          <p className="py-10 text-center text-muted-foreground">{props.emptyText || 'Нічого не знайдено'}</p>
        )}
        {props.busy && (
          <div className="absolute inset-0 z-20 flex items-start justify-center bg-background/60 pt-24">
            <Spinner />
          </div>
        )}
      </div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600 dark:border-gray-700 dark:border-t-brand-400" />
      <span className="sr-only">Завантаження…</span>
    </div>
  );
}

const btn =
  'inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-sm hover:border-primary hover:text-primary disabled:opacity-50';
const thCls =
  'border-b border-r border-border bg-muted px-2 py-2 text-left align-middle text-xs uppercase tracking-wide text-foreground/80 select-none';
const tdCls = 'border-b border-r border-border px-2 py-1.5';

// ---------- фільтр колонки ----------
function ColumnFilter<T>(p: {
  col: GridColumn<T>;
  filter?: GridFilter;
  active: boolean;
  countsFor: () => Map<string, number>;
  onChange: (f: GridFilter | null) => void;
  sort: 1 | -1 | null;
  onSort: (d: 1 | -1 | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            'rounded p-1 hover:bg-background',
            p.active ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'text-muted-foreground opacity-60 group-hover:opacity-100'
          )}
          title="Фільтр і сортування"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <Filter className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3 text-sm normal-case tracking-normal">
        {open && <FilterBody {...p} />}
      </PopoverContent>
    </Popover>
  );
}

function FilterBody<T>(p: {
  col: GridColumn<T>;
  filter?: GridFilter;
  countsFor: () => Map<string, number>;
  onChange: (f: GridFilter | null) => void;
  sort: 1 | -1 | null;
  onSort: (d: 1 | -1 | null) => void;
}) {
  const { col, filter, onChange } = p;
  const kind = col.kind!;
  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        <button className={cn(btn, 'flex-1 justify-center', p.sort === 1 && 'border-primary text-primary')} onClick={() => p.onSort(p.sort === 1 ? null : 1)}>
          <ArrowUp className="h-3.5 w-3.5" /> {kind === 'date' || kind === 'num' ? 'Зростання' : 'А → Я'}
        </button>
        <button className={cn(btn, 'flex-1 justify-center', p.sort === -1 && 'border-primary text-primary')} onClick={() => p.onSort(p.sort === -1 ? null : -1)}>
          <ArrowDown className="h-3.5 w-3.5" /> {kind === 'date' || kind === 'num' ? 'Спадання' : 'Я → А'}
        </button>
      </div>
      {kind === 'cat' && <CatFilter {...p} />}
      {kind === 'text' && (
        <input
          autoFocus
          className={inputCls}
          placeholder="Містить…"
          value={filter?.kind === 'text' ? filter.q : ''}
          onChange={(e) => onChange(e.target.value ? { kind: 'text', q: e.target.value } : null)}
        />
      )}
      {(kind === 'date' || kind === 'num') && (
        <div className="grid grid-cols-2 gap-2">
          {(['from', 'to'] as const).map((side) => (
            <label key={side} className="text-xs text-muted-foreground">
              {side === 'from' ? 'Від' : 'До'}
              <input
                type={kind === 'date' ? 'date' : 'number'}
                className={inputCls}
                value={(filter?.kind === 'range' && filter[side]) || ''}
                onChange={(e) => {
                  const cur = filter?.kind === 'range' ? filter : { kind: 'range' as const };
                  const next = { ...cur, [side]: e.target.value || undefined };
                  onChange(next.from || next.to ? next : null);
                }}
              />
            </label>
          ))}
        </div>
      )}
      {filter && (
        <button className={cn(btn, 'w-full justify-center')} onClick={() => onChange(null)}>
          <X className="h-3.5 w-3.5" /> Очистити фільтр колонки
        </button>
      )}
    </div>
  );
}

const inputCls =
  'mt-0.5 w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary';

function CatFilter<T>(p: { col: GridColumn<T>; filter?: GridFilter; countsFor: () => Map<string, number>; onChange: (f: GridFilter | null) => void }) {
  const counts = useMemo(() => p.countsFor(), [p]);
  const [q, setQ] = useState('');
  const values = useMemo(() => {
    const v = Array.from(counts.keys()).sort((a, b) => {
      if (!a || !b) return a ? -1 : b ? 1 : 0; // «(порожньо)» — в кінці
      return collator.compare(a, b) * (p.col.catOrder === 'desc' ? -1 : 1);
    });
    return v;
  }, [counts, p.col.catOrder]);
  const allowed = p.filter?.kind === 'cat' ? new Set(p.filter.values) : null; // null = усі
  const isOn = (v: string) => !allowed || allowed.has(v);
  const shown = q ? values.filter((v) => lc(v || EMPTY).includes(lc(q))) : values;

  const commit = (set: Set<string>) => {
    if (values.every((v) => set.has(v))) p.onChange(null); // усе відмічено = без фільтра
    else p.onChange({ kind: 'cat', values: Array.from(set) });
  };
  const toggle = (v: string) => {
    const set = new Set(allowed ?? values);
    if (set.has(v)) set.delete(v);
    else set.add(v);
    commit(set);
  };
  const allShownOn = shown.every(isOn);
  const toggleShown = () => {
    const set = new Set(allowed ?? values);
    if (q) {
      // як у Excel: «вибрати всі результати пошуку»
      if (allShownOn) shown.forEach((v) => set.delete(v));
      else return commit(new Set(shown));
    } else if (allShownOn) set.clear();
    else values.forEach((v) => set.add(v));
    commit(set);
  };

  return (
    <div className="space-y-2">
      <input autoFocus className={inputCls} placeholder="Пошук значення…" value={q} onChange={(e) => setQ(e.target.value)} />
      <label className="flex cursor-pointer items-center gap-2 border-b border-border pb-1.5 font-medium">
        <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--primary))]" checked={allShownOn} onChange={toggleShown} />
        {q ? 'Усі знайдені' : 'Усі'}
      </label>
      <div className="max-h-64 space-y-0.5 overflow-auto pr-1">
        {shown.map((v) => (
          <div key={v} className="group/v flex items-center gap-2 rounded px-1 hover:bg-muted">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-0.5">
              <input type="checkbox" className="h-4 w-4 shrink-0 accent-[rgb(var(--primary))]" checked={isOn(v)} onChange={() => toggle(v)} />
              <span className={cn('truncate', !v && 'italic text-muted-foreground')} title={v || EMPTY}>
                {v || EMPTY}
              </span>
            </label>
            <button
              className="hidden text-xs text-primary hover:underline group-hover/v:inline"
              onClick={() => commit(new Set([v]))}
              title="Залишити лише це значення"
            >
              лише
            </button>
            <span className="text-xs tabular-nums text-muted-foreground">{counts.get(v)}</span>
          </div>
        ))}
        {!shown.length && <p className="py-2 text-center text-muted-foreground">Немає значень</p>}
      </div>
    </div>
  );
}

function FilterChip<T>({ col, f, onClear }: { col: GridColumn<T>; f: GridFilter; onClear: () => void }) {
  const fmt = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split('-').reverse().join('.') : s);
  const text =
    f.kind === 'cat'
      ? f.values.length <= 2
        ? f.values.map((v) => v || EMPTY).join(', ')
        : `${f.values.length} знач.`
      : f.kind === 'text'
        ? `«${f.q}»`
        : [f.from && `від ${fmt(f.from)}`, f.to && `до ${fmt(f.to)}`].filter(Boolean).join(' ');
  return (
    <span className="inline-flex max-w-xs items-center gap-1 rounded-full bg-primary/10 py-1 pl-3 pr-1 text-xs text-primary">
      <span className="truncate">
        {col.title}: {text}
      </span>
      <button className="rounded-full p-0.5 hover:bg-primary/20" onClick={onClear} title="Прибрати фільтр">
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

function ColumnsMenu<T>(p: {
  order: string[];
  colMap: Map<string, GridColumn<T>>;
  isVisible: (c: GridColumn<T>) => boolean;
  onToggle: (k: string, v: boolean) => void;
  onAll: () => void;
  onReset: () => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className={btn} title="Які колонки показувати">
          <Columns3 className="h-4 w-4" /> Колонки
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3 text-sm">
        <p className="mb-2 text-xs text-muted-foreground">Порядок змінюється перетягуванням заголовків у таблиці.</p>
        <div className="max-h-80 space-y-0.5 overflow-auto">
          {p.order.map((k) => {
            const c = p.colMap.get(k)!;
            return (
              <label key={k} className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-muted">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[rgb(var(--primary))]"
                  checked={p.isVisible(c)}
                  onChange={(e) => p.onToggle(k, e.target.checked)}
                />
                {c.title}
              </label>
            );
          })}
        </div>
        <div className="mt-2 flex gap-2 border-t border-border pt-2">
          <button className={cn(btn, 'flex-1 justify-center')} onClick={p.onAll}>
            Усі
          </button>
          <button className={cn(btn, 'flex-1 justify-center')} onClick={p.onReset} title="Типові видимість, порядок, ширина й висота">
            Типовий вигляд
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
