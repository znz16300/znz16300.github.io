// Дані «Участь у конкурсах»: відповіді Google Форми → записи для таблиці досягнень.
import { loadPublicSheet } from '@/api/googleSheetCsv';

/** Таблиця відповідей (має бути відкрита для перегляду за посиланням) */
export const ACHIEVEMENTS_SHEET = { id: '1hXRK0EdqG-yMdKVOEaThpXD9qSFCQnKzdrjQLa9HzeQ', gid: '1734158890' };

const TEACHER_TARGET = 'педагогічного працівника';
const SINGLE_STAGE = 'конкурс проводиться в один етап';
const ONE_STUDENT = 'одного';
const REMOVE_PHRASES = ['результат наразі невідомий, уведу пізніше', 'Нічого з зазначеного', 'Немає у переліку'];

export type ResultGroup = 'Перемога' | 'Призове місце' | 'Участь' | 'Інше' | 'Очікується';
export const RESULT_GROUPS: ResultGroup[] = ['Перемога', 'Призове місце', 'Інше', 'Участь', 'Очікується'];

export interface Achievement {
  id: number; // номер рядка в таблиці
  added: string; // позначка часу, ISO «рррр-мм-дд гг:хх»
  teacher: string;
  own: boolean;
  kind: 'Власне' | 'Учнів';
  date: string; // ISO рррр-мм-дд
  /** Рік дати виправлено автоматично (напр. «0026» → 2026): як було в таблиці */
  dateFix: string;
  year: string; // навчальний рік «2025/2026» (1 липня — 30 червня)
  title: string;
  info: string;
  category: string;
  subject: string;
  level: string;
  stage: string;
  students: string;
  classes: string[];
  result: string;
  group: ResultGroup;
  files: string[];
}

// Заголовки стовпців (порівняння без регістру й зайвих пробілів; довгі — за початком)
const COLS = {
  added: 'Позначка часу',
  teacher: 'Педагогічний працівник',
  level: 'Рівень, на якому організовано конкурс',
  stage: 'Етап конкурсу',
  date: 'Дата конкурсу, заходу',
  subject: 'Предмет, номінація',
  customNomination: 'Впишіть номінацію',
  target: 'Конкурс, захід, відзначення для',
  teacherEventTitle: 'Назва конкурсу, заходу (якщо назви немає у списку',
  teacherEventDesc: 'Вкажіть додаткову інформацію',
  category: 'категорія',
  studentEventTitle: 'Назва конкурсу, заходу',
  studentEventDesc: 'Опишіть конкурс',
  studentCount: 'Скільки учнів реєструєте',
  cls: 'Клас',
  studentName: "Прізвище та ім'я здобувача освіти",
  group: 'Якщо група учнів',
  result: 'Результативність участі',
  files: 'Завантажте наявні матеріали',
} as const;
type ColKey = keyof typeof COLS;

const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/[’ʼ`]/g, "'").trim().toLocaleLowerCase('uk');

function mapColumns(headers: string[]) {
  const h = headers.map(norm);
  const idx = {} as Record<ColKey, number>;
  const used = new Set<number>();
  // спершу точні збіги, потім — за початком (щоб «Назва конкурсу, заходу» не забрала довшу назву)
  (Object.keys(COLS) as ColKey[]).forEach((k) => {
    const i = h.indexOf(norm(COLS[k]));
    if (i >= 0 && !used.has(i)) {
      idx[k] = i;
      used.add(i);
    }
  });
  (Object.keys(COLS) as ColKey[]).forEach((k) => {
    if (idx[k] !== undefined) return;
    const i = h.findIndex((x, j) => !used.has(j) && x.startsWith(norm(COLS[k])));
    idx[k] = i;
    if (i >= 0) used.add(i);
  });
  // «Оберіть учня чи учнів 7-Б» — по стовпцю на клас; link_2…link_10 — додаткові файли
  const pupilCols = headers
    .map((x, i) => ({ i, m: x.trim().match(/^Оберіть учня чи учнів\s*(.*)$/i) }))
    .filter((x) => x.m)
    .map((x) => ({ i: x.i, cls: x.m![1].trim() }));
  const linkCols = h.map((x, i) => (/^link_\d+$/.test(x) ? i : -1)).filter((i) => i >= 0);
  return { idx, pupilCols, linkCols };
}

export function cleanText(v: string): string {
  let s = (v || '').trim();
  REMOVE_PHRASES.forEach((p) => {
    s = s.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '');
  });
  return s
    .replace(/\s{2,}/g, ' ')
    .replace(/\s([,.!?;:])/g, '$1')
    .replace(/^[\s,.;:|-]+|[\s,;:|-]+$/g, '')
    .trim();
}

/** Рік з помилкою введення: «0026», «026», «26» → 2026 (двозначний рік — 2000-ні) */
export function fixYear(y: number): number {
  return y < 100 ? 2000 + y : y;
}

export interface ParsedDate {
  date: string; // рррр-мм-дд
  time: string; // гг:хх або ''
  /** Якщо рік виправлено — як було написано в таблиці */
  rawYear?: string;
}

/** «11.07.2025», «11.07.2025 22:56:29», «2025-07-11», «11.07.0026» → { date: '2026-07-11', … } */
export function parseDate(v: string): ParsedDate | null {
  const s = (v || '').trim();
  let d: string, mo: string, y: string, hh: string | undefined, mm: string | undefined;
  let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{1,4})(?:\D+(\d{1,2}):(\d{2}))?/);
  if (m) [, d, mo, y, hh, mm] = m;
  else {
    m = s.match(/^(\d{1,4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    [, y, mo, d, hh, mm] = m;
  }
  const year = fixYear(+y);
  if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return null;
  return {
    date: `${year}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`,
    time: hh ? `${hh.padStart(2, '0')}:${mm}` : '',
    rawYear: String(year) !== y ? y : undefined,
  };
}

export const fmtDate = (iso: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('.') + iso.slice(10) : '');

export function schoolYear(iso: string): string {
  const y = +iso.slice(0, 4);
  const s = +iso.slice(5, 7) >= 7 ? y : y - 1;
  return `${s}/${s + 1}`;
}

const L = 'a-zа-яіїєґ'; // літери: римські цифри шукаємо лише як окреме слово
const PRIZE = new RegExp(`призер|[23]\\s*міс|(^|[^${L}])(ii|iii|іі|ііі)\\s*(міс|ступ)|друг|трет|лауреат`);
const WIN = new RegExp(`перемож|гран[-\\s]?прі|абсолютн|(^|[^${L}])(i|і|1)\\s*(міс|ступ)|перш`);
const PART = /учасн|сертиф|свідоцтв|подяк|участ/;

export function resultGroup(res: string): ResultGroup {
  if (!res) return 'Очікується';
  const s = res.toLocaleLowerCase('uk');
  if (PRIZE.test(s)) return 'Призове місце';
  if (WIN.test(s)) return 'Перемога';
  if (PART.test(s)) return 'Участь';
  return 'Інше';
}

const uniq = (arr: string[]) => {
  const seen = new Set<string>();
  return arr.filter((s) => {
    const k = s.toLocaleLowerCase('uk');
    if (!s || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

export function toAchievements(headers: string[], rows: string[][]): Achievement[] {
  const { idx, pupilCols, linkCols } = mapColumns(headers);
  if (idx.teacher < 0 || idx.date < 0) {
    throw new Error('У таблиці не знайдено стовпців «Педагогічний працівник» і «Дата конкурсу, заходу»');
  }
  const out: Achievement[] = [];
  rows.forEach((row, i) => {
    const raw = (k: ColKey) => (idx[k] >= 0 ? (row[idx[k]] || '').trim() : '');
    const c = (k: ColKey) => cleanText(raw(k));
    const teacher = raw('teacher');
    const d = parseDate(raw('date'));
    if (!teacher || !d) return;

    const own = raw('target').toLocaleLowerCase('uk') === TEACHER_TARGET;
    const parts = uniq(
      own
        ? [c('teacherEventTitle'), c('customNomination'), c('teacherEventDesc')]
        : [c('studentEventTitle'), c('teacherEventTitle'), c('studentEventDesc'), c('teacherEventDesc')]
    );

    let stage = raw('stage');
    stage = stage.toLocaleLowerCase('uk') === SINGLE_STAGE ? 'Один етап' : cleanText(stage);
    if (stage && !/етап/i.test(stage)) stage += ' етап';

    let students = '';
    const classes: string[] = [];
    if (!own) {
      const name = c('studentName');
      const cls = c('cls');
      const single = name ? name + (cls ? ` (${cls})` : '') : '';
      const picked: string[] = [];
      pupilCols.forEach(({ i: ci, cls: pc }) => {
        const v = (row[ci] || '').trim();
        if (!v) return;
        v.split(/\s*,\s*/)
          .filter(Boolean)
          .forEach((n) => picked.push(pc ? `${n} (${pc})` : n));
        if (pc) classes.push(pc);
      });
      const group = c('group');
      students =
        raw('studentCount').toLocaleLowerCase('uk') === ONE_STUDENT
          ? single || picked.join(', ') || group
          : picked.join(', ') || group || single;
      if (cls) classes.push(cls);
      (group.match(/\d{1,2}\s*-?\s*[А-ЯІЇЄҐA-Z]/g) || []).forEach((x) => classes.push(x.replace(/^(\d{1,2})\s*-?\s*/, '$1-')));
    }

    const files = [idx.files, ...linkCols]
      .filter((ci) => ci >= 0)
      .flatMap((ci) => (row[ci] || '').split(/[\s,]+/))
      .filter((u) => /^https?:\/\//.test(u));

    const added = parseDate(raw('added'));
    const result = c('result');
    out.push({
      id: i + 2,
      added: added ? `${added.date} ${added.time}`.trim() : '',
      teacher,
      own,
      kind: own ? 'Власне' : 'Учнів',
      date: d.date,
      dateFix: d.rawYear ? `рік «${d.rawYear}» → ${d.date.slice(0, 4)}` : '',
      year: schoolYear(d.date),
      title: parts[0] || '(без назви)',
      info: parts.slice(1).join('. '),
      category: c('category'),
      subject: c('subject') || (own ? '' : c('customNomination')),
      level: c('level'),
      stage,
      students,
      classes: uniq(classes.map((x) => x.toUpperCase())),
      result,
      group: resultGroup(result),
      files: Array.from(new Set(files)),
    });
  });
  return out;
}

export interface AchievementsData {
  items: Achievement[];
  loadedAt: Date;
}

/** Завантаження з кешем у межах вкладки; force — примусово з таблиці. */
export async function loadAchievements(force = false): Promise<AchievementsData> {
  const t = await loadPublicSheet(ACHIEVEMENTS_SHEET.id, ACHIEVEMENTS_SHEET.gid, force);
  return { items: toAchievements(t.headers, t.rows), loadedAt: t.loadedAt };
}

/** Перелік «Результат (кількість)» без «учасник», порожніх і довгих (> 20 символів) — як у старому звіті */
export function resultsBreakdown(items: Achievement[]): string {
  const d = new Map<string, number>();
  items.forEach((r) => {
    if (!r.result || r.result.length > 20 || r.result.toLocaleLowerCase('uk') === 'учасник') return;
    d.set(r.result, (d.get(r.result) || 0) + 1);
  });
  return Array.from(d.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'uk'))
    .map(([k, v]) => `${k} (${v})`)
    .join(', ');
}

/** Текстовий звіт у форматі колишнього скрипта (по педагогах) */
export function toTextReport(items: Achievement[]): string {
  const byT = new Map<string, Achievement[]>();
  [...items]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
    .forEach((r) => {
      if (!byT.has(r.teacher)) byT.set(r.teacher, []);
      byT.get(r.teacher)!.push(r);
    });
  const out: string[] = [];
  Array.from(byT.keys())
    .sort((a, b) => a.localeCompare(b, 'uk'))
    .forEach((t) => {
      const list = byT.get(t)!;
      const own = list.filter((r) => r.own);
      const st = list.filter((r) => !r.own);
      out.push(t);
      if (own.length) {
        out.push('Власні досягнення');
        own.forEach((r) => out.push(`💁${[r.title, r.info].filter(Boolean).join('. ')} (${fmtDate(r.date)}). ${r.result}`.trim()));
        out.push(`Всього: ${own.length}`);
      }
      if (st.length) {
        out.push('Досягнення учнів');
        st.forEach((r) =>
          out.push(
            '📌' +
              [r.title + (r.subject ? ` (${r.subject})` : ''), r.stage, `(${fmtDate(r.date)}) ${r.students}`.trim(), r.result]
                .filter(Boolean)
                .join(' | ')
          )
        );
        const br = resultsBreakdown(st);
        out.push(`Всього: ${st.length}.` + (br ? ` З них: ${br}` : ''));
      }
      out.push('');
    });
  return out.join('\n');
}
