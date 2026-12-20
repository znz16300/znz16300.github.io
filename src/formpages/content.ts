// Підготовка тексту з форми: очищення HTML + розстановка фото за позначками {{1}}.
//
// Текст у форму може вставити будь-хто, хто знає посилання, тому HTML очищається
// за білим списком: скрипти, обробники on*, небезпечні посилання й чужі iframe прибираються.
import { photoFallback, photoLh3 } from './photos';
import type { FormPhoto } from './types';

/** strip — позначки {{n}} прибираються; inline — замінюються фото; auto — ще й решта фото розставляється між абзацами */
export type PlaceMode = 'strip' | 'inline' | 'auto';

export interface Prepared {
  html: string;
  /** номери (з 0) фото, що вже стоять у тексті */
  used: number[];
}

const ALLOWED_TAGS = new Set(
  ('a abbr b blockquote br caption cite code col colgroup dd del details div dl dt em figcaption figure ' +
    'h1 h2 h3 h4 h5 h6 hr i iframe img ins kbd li mark ol p pre q s small span strong sub summary sup ' +
    'table tbody td tfoot th thead tr u ul').split(' '),
);
// ці теги видаляються разом із вмістом (решта невідомих — «розгортається», текст лишається)
const DROP_TAGS = new Set(
  ('script style object embed form input button textarea select link meta base svg math template noscript ' +
    'audio video canvas applet frame frameset title head').split(' '),
);
const ALLOWED_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'width', 'height', 'colspan', 'rowspan', 'target', 'rel',
  'style', 'align', 'start', 'allowfullscreen', 'frameborder', 'allow',
]);
const ALLOWED_STYLE = new Set([
  'color', 'background-color', 'text-align', 'font-size', 'font-weight', 'font-style', 'text-decoration',
  'line-height', 'margin', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right', 'padding',
  'width', 'max-width', 'height', 'float', 'border', 'border-collapse', 'vertical-align',
]);
const IFRAME_HOSTS = [
  'www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'docs.google.com', 'drive.google.com',
  'www.google.com', 'maps.google.com',
];
const DRIVE_URL = /^https?:\/\/(?:drive|docs)\.google\.com\/.*?(?:[?&]id=|\/d\/)([-\w]{20,})/i;

const PLACEHOLDER = /\{\{\s*(\d+)\s*(?::\s*(left|right|center|wide))?\s*\}\}/gi;

function safeUrl(value: string, isImage: boolean): string | null {
  const v = value.replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim();
  if (/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(v)) return v;
  if (isImage && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(v)) return v;
  return null;
}

function cleanStyle(style: string): string {
  return style
    .split(';')
    .map((d) => d.trim())
    .filter((d) => {
      const i = d.indexOf(':');
      if (i < 0) return false;
      const prop = d.slice(0, i).trim().toLowerCase();
      const val = d.slice(i + 1);
      return ALLOWED_STYLE.has(prop) && !/url\(|expression|javascript|@import|[<>\\]/i.test(val);
    })
    .join('; ');
}

/** Чистить атрибути елемента; повертає false, якщо сам елемент треба прибрати. */
function cleanElement(el: Element): boolean {
  const tag = el.tagName.toLowerCase();

  for (const attr of Array.from(el.attributes)) {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) el.removeAttribute(attr.name);
  }

  const href = el.getAttribute('href');
  if (href !== null) {
    const ok = safeUrl(href, false);
    if (ok) el.setAttribute('href', ok);
    else el.removeAttribute('href');
  }
  if (tag === 'a' && el.getAttribute('href') && !el.getAttribute('href')!.startsWith('#')) {
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener noreferrer');
  } else {
    el.removeAttribute('target');
  }

  const style = el.getAttribute('style');
  if (style !== null) {
    const cleaned = cleanStyle(style);
    if (cleaned) el.setAttribute('style', cleaned);
    else el.removeAttribute('style');
  }

  if (tag === 'img') {
    const raw = el.getAttribute('src') ?? '';
    const drive = raw.match(DRIVE_URL);
    if (drive) {
      el.setAttribute('src', photoLh3({ id: drive[1] }, 1000));
      el.setAttribute('data-fallback', photoFallback({ id: drive[1] }, 1000));
    } else {
      const ok = safeUrl(raw, true);
      if (!ok) return false;
      el.setAttribute('src', ok);
    }
    el.setAttribute('loading', 'lazy');
    el.setAttribute('decoding', 'async');
    el.setAttribute('referrerpolicy', 'no-referrer');
  }

  if (tag === 'iframe') {
    try {
      const u = new URL(el.getAttribute('src') ?? '', 'https://invalid.local');
      if (u.protocol !== 'https:' || !IFRAME_HOSTS.includes(u.hostname)) return false;
      if (u.hostname === 'www.google.com' && !u.pathname.startsWith('/maps')) return false;
    } catch {
      return false;
    }
    el.setAttribute('loading', 'lazy');
  }
  return true;
}

function sanitizeNode(parent: Node) {
  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      parent.removeChild(child);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as Element;
      const tag = el.tagName.toLowerCase();
      if (DROP_TAGS.has(tag)) {
        parent.removeChild(el);
        continue;
      }
      sanitizeNode(el);
      if (!ALLOWED_TAGS.has(tag)) {
        // невідомий тег — лишаємо його вміст
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
      } else if (!cleanElement(el)) {
        parent.removeChild(el);
      }
    }
  }
}

/** Якщо в тексті немає жодного блокового тегу — це «звичайний» текст з форми: порожній рядок = абзац. */
export function normalizeHtml(raw: string): string {
  const t = (raw ?? '').replace(/\r\n?/g, '\n').trim();
  if (!t) return '';
  if (/<\s*(p|div|br|ul|ol|li|h[1-6]|table|blockquote|pre|figure|hr)\b/i.test(t)) return t;
  return t
    .split(/\n{2,}/)
    .map((par) => `<p>${par.trim().replace(/\n/g, '<br>')}</p>`)
    .join('');
}

type Align = 'left' | 'right' | 'center' | 'wide';

function makeFigure(doc: Document, photo: FormPhoto, index: number, align: Align): HTMLElement {
  const fig = doc.createElement('span');
  fig.className = `fp-fig fp-fig--${align}`;
  fig.setAttribute('data-photo', String(index));
  fig.setAttribute('role', 'button');
  fig.setAttribute('tabindex', '0');
  fig.setAttribute('aria-label', `Відкрити фото ${index + 1}`);
  const img = doc.createElement('img');
  img.src = photoLh3(photo, 1000);
  img.alt = `Фото ${index + 1}`;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.setAttribute('data-fallback', photoFallback(photo, 1000));
  fig.appendChild(img);
  return fig;
}

function replacePlaceholders(doc: Document, root: HTMLElement, photos: FormPhoto[], mode: PlaceMode, used: Set<number>) {
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    PLACEHOLDER.lastIndex = 0;
    if (PLACEHOLDER.test(n.nodeValue ?? '')) nodes.push(n as Text);
  }
  for (const node of nodes) {
    const text = node.nodeValue ?? '';
    const frag = doc.createDocumentFragment();
    let last = 0;
    PLACEHOLDER.lastIndex = 0;
    for (let m = PLACEHOLDER.exec(text); m; m = PLACEHOLDER.exec(text)) {
      if (m.index > last) frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
      const idx = Number(m[1]) - 1;
      if (mode !== 'strip' && photos[idx]) {
        frag.appendChild(makeFigure(doc, photos[idx], idx, ((m[2] || 'center').toLowerCase() as Align)));
        used.add(idx);
      }
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(doc.createTextNode(text.slice(last)));
    node.parentNode?.replaceChild(frag, node);
  }
}

/** Фото, яких немає в тексті, рівномірно розкладаються між абзацами (ліворуч/праворуч по черзі). */
function autoPlace(doc: Document, root: HTMLElement, photos: FormPhoto[], used: Set<number>) {
  const rest = photos.map((_, i) => i).filter((i) => !used.has(i));
  if (!rest.length) return;
  const blocks = Array.from(root.children);
  rest.forEach((photoIndex, k) => {
    const fig = makeFigure(doc, photos[photoIndex], photoIndex, k % 2 === 0 ? 'right' : 'left');
    const target = blocks[Math.floor((k * blocks.length) / rest.length)];
    if (target) target.parentNode!.insertBefore(fig, target);
    else root.appendChild(fig);
    used.add(photoIndex);
  });
}

export function prepareContent(raw: string, photos: FormPhoto[], mode: PlaceMode): Prepared {
  const doc = new DOMParser().parseFromString(`<body>${normalizeHtml(raw)}</body>`, 'text/html');
  const root = doc.body;
  sanitizeNode(root);
  const used = new Set<number>();
  replacePlaceholders(doc, root, photos, mode, used);
  if (mode === 'auto') autoPlace(doc, root, photos, used);
  return { html: root.innerHTML, used: [...used].sort((a, b) => a - b) };
}
