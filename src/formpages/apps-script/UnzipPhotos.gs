/**
 * Розпаковує ZIP з фото, завантажений через Google Форму, і вписує посилання на фото
 * у той самий рядок таблиці відповідей (через кому, у порядку назв файлів).
 *
 * ВСТАНОВЛЕННЯ (один раз):
 *  1. Відкрийте таблицю відповідей → Розширення → Apps Script.
 *  2. Вставте цей код замість наявного, збережіть (дискета).
 *  3. Угорі виберіть функцію setup → Виконати → дайте дозволи
 *     («Додатково» → «Перейти до проєкту…» — це ваш власний скрипт).
 *  Далі все працює саме: кожна нова відповідь з ZIP розпаковується автоматично.
 *
 * У ФОРМІ питання з архівом має містити «ZIP» або «архів» у назві
 * (напр. «Архів ZIP з фото»), а обмеження типів файлів — вимкнене (zip немає в списку Google).
 */

const CONFIG = {
  // Папка на Диску для розпакованих фото. Порожньо = створити «Фото сторінок сайту» у «Мій диск».
  ROOT_FOLDER_ID: '12x5fyihd3ojshAVH_eRvi2eAiLfHO87L',
  // Аркуш із відповідями. Порожньо = перший аркуш таблиці.
  SHEET_NAME: 'Відповіді форми (1)',
  // Стовпець із ZIP шукається за частиною назви (без урахування регістру)
  ZIP_HEADER_PARTS: ['zip', 'архів'],
  // Стовпець із назвою сторінки (лише для назви папки)
  TITLE_HEADER_PARTS: ['назва'],
  // Куди писати посилання (стовпець створюється сам). Слово «фото» в назві — обов'язкове для сайту.
  RESULT_HEADER: 'Фото (розпаковано)',
  // Куди писати результат: «OK: 27 фото» або текст помилки
  STATUS_HEADER: 'Розпакування (статус)',
  IMAGE_EXT: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
};

/** Запустіть один раз вручну: створює тригер «під час надсилання форми». */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const has = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === 'onFormSubmit';
  });
  if (!has) ScriptApp.newTrigger('onFormSubmit').forSpreadsheet(ss).onFormSubmit().create();
  rootFolder_(); // одразу створює й відкриває для читання папку з фото
  Logger.log('Готово. Тригер ' + (has ? 'уже був' : 'створено') + '.');
}

/** Тригер: нова відповідь форми. */
function onFormSubmit(e) {
  processRow_(e.range.getSheet(), e.range.getRow());
}

/** Вручну: обробити всі рядки, де ZIP є, а результату ще немає (напр. якщо тригер не спрацював). */
function processPending() {
  const sheet = getSheet_();
  for (let row = 2; row <= sheet.getLastRow(); row++) processRow_(sheet, row);
}

// ---------------------------------------------------------------- основна логіка

function processRow_(sheet, row) {
  const headers = headers_(sheet);
  const values = sheet.getRange(row, 1, 1, headers.length).getValues()[0];

  const zipIds = [];
  headers.forEach(function (h, i) {
    if (matches_(h, CONFIG.ZIP_HEADER_PARTS)) extractIds_(String(values[i])).forEach(function (id) { zipIds.push(id); });
  });
  if (!zipIds.length) return;

  const resultCol = ensureColumn_(sheet, CONFIG.RESULT_HEADER);
  const statusCol = ensureColumn_(sheet, CONFIG.STATUS_HEADER);
  if (String(sheet.getRange(row, resultCol).getValue()).trim()) return; // уже оброблено

  const titleIdx = headers.findIndex(function (h) { return matches_(h, CONFIG.TITLE_HEADER_PARTS); });
  const title = titleIdx >= 0 ? String(values[titleIdx]) : 'Сторінка';

  try {
    const folder = rootFolder_().createFolder(safeName_(title) + ' — рядок ' + row + ' — ' + Utilities.formatDate(new Date(), 'Europe/Kyiv', 'yyyy-MM-dd HH:mm'));
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const urls = [];
    zipIds.forEach(function (zipId) {
      unzipImages_(zipId).forEach(function (img) {
        const name = pad_(urls.length + 1, 3) + '_' + img.name;
        const file = folder.createFile(img.blob.setName(name));
        urls.push('https://drive.google.com/open?id=' + file.getId());
      });
    });
    if (!urls.length) throw new Error('В архіві не знайдено зображень (' + CONFIG.IMAGE_EXT.join(', ') + ')');

    sheet.getRange(row, resultCol).setValue(urls.join(', '));
    sheet.getRange(row, statusCol).setValue('OK: ' + urls.length + ' фото');
  } catch (err) {
    sheet.getRange(row, statusCol).setValue('ПОМИЛКА: ' + (err && err.message ? err.message : err));
    throw err;
  }
}

/** Повертає [{name, blob}] — лише зображення, у природному порядку назв (2 перед 10). */
function unzipImages_(zipId) {
  const blob = DriveApp.getFileById(zipId).getBlob().setContentType('application/zip');
  const items = Utilities.unzip(blob)
    .map(function (b) { return { path: b.getName(), blob: b }; })
    .filter(function (it) { return isImagePath_(it.path) && it.blob.getBytes().length > 0; });
  items.sort(function (a, b) { return naturalCompare_(a.path, b.path); });
  return items.map(function (it) { return { name: baseName_(it.path), blob: it.blob }; });
}

// ---------------------------------------------------------------- допоміжні

function isImagePath_(path) {
  if (/(^|\/)(__MACOSX|\.DS_Store)(\/|$)/i.test(path)) return false;
  const base = baseName_(path);
  if (!base || base.indexOf('._') === 0) return false;
  const m = base.toLowerCase().match(/\.([a-z0-9]+)$/);
  return !!m && CONFIG.IMAGE_EXT.indexOf(m[1]) >= 0;
}

function baseName_(path) {
  return String(path).split('/').pop();
}

/** Порівняння «за людськи»: фото2 < фото10; регістр не важливий. */
function naturalCompare_(a, b) {
  const ta = String(a).toLowerCase().match(/\d+|\D+/g) || [];
  const tb = String(b).toLowerCase().match(/\d+|\D+/g) || [];
  for (let i = 0; i < Math.min(ta.length, tb.length); i++) {
    const x = ta[i], y = tb[i];
    if (x === y) continue;
    if (/^\d/.test(x) && /^\d/.test(y)) {
      const d = Number(x) - Number(y);
      if (d) return d;
    }
    return x < y ? -1 : 1;
  }
  return ta.length - tb.length;
}

function extractIds_(text) {
  const ids = [];
  const re = /(?:[?&]id=|\/d\/)([-\w]{20,})/g;
  let m;
  while ((m = re.exec(text))) if (ids.indexOf(m[1]) < 0) ids.push(m[1]);
  return ids;
}

function pad_(n, width) {
  let s = String(n);
  while (s.length < width) s = '0' + s;
  return s;
}

function safeName_(s) {
  return String(s).replace(/[\\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'Сторінка';
}

function matches_(header, parts) {
  const h = String(header).toLowerCase();
  return parts.some(function (p) { return h.indexOf(p) >= 0; });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActive();
  return CONFIG.SHEET_NAME ? ss.getSheetByName(CONFIG.SHEET_NAME) : ss.getSheets()[0];
}

function headers_(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
}

/** Номер стовпця (з 1) із такою назвою; якщо немає — додає справа. */
function ensureColumn_(sheet, header) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const i = headers_(sheet).indexOf(header);
    if (i >= 0) return i + 1;
    const col = sheet.getLastColumn() + 1;
    sheet.getRange(1, col).setValue(header);
    return col;
  } finally {
    lock.releaseLock();
  }
}

function rootFolder_() {
  if (CONFIG.ROOT_FOLDER_ID) return DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  const name = 'Фото сторінок сайту';
  const it = DriveApp.getFoldersByName(name);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(name);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return folder;
}
