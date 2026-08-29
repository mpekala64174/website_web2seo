/**
 * Migracja tresci z WordPressa (web2seo.pl) do kolekcji Astro.
 *
 * Skrypt jest w praktyce jednorazowy, ale idempotentny — mozna go puscic
 * ponownie, zeby odswiezyc tresci z WP dopoki stary serwis jeszcze stoi.
 * Po zdjeciu WordPressa zrodlem prawdy sa pliki .mdx w repo.
 *
 *   node scripts/migrate-wp.mjs            # z cache, jesli istnieje
 *   node scripts/migrate-wp.mjs --refresh  # wymus ponowne pobranie z API
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const WP = 'https://web2seo.pl/wp-json/wp/v2';
const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.migration-cache');
const BLOG_OUT = path.join(ROOT, 'src/content/blog');
const PAGES_OUT = path.join(ROOT, 'src/content/pages');
const ASSETS = path.join(ROOT, 'src/assets/blog');
const DOWNLOADS = path.join(ROOT, 'public/pliki');
const REFRESH = process.argv.includes('--refresh');

const warnings = [];
const warn = (m) => {
  warnings.push(m);
  console.warn('  ! ' + m);
};

/* ---------------------------------------------------------------- pobieranie */

async function fetchCached(name, url) {
  const file = path.join(CACHE, `${name}.json`);
  if (!REFRESH) {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch {
      /* brak cache — pobieramy */
    }
  }
  console.log(`  -> GET ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  const data = await res.json();
  await fs.mkdir(CACHE, { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), 'utf8');
  return data;
}

/* ------------------------------------------------------------------- obrazki */

/**
 * WP w tresci podmienia obrazki na miniatury (`-300x200`). Budujemy indeks
 * "dowolny URL rozmiaru -> oryginal", zeby do repo trafily pelne wersje.
 */
function buildMediaIndex(media) {
  const index = new Map();
  for (const m of media) {
    const full = {
      url: m.source_url,
      alt: m.alt_text || '',
      caption: stripTags(m.caption?.rendered || ''),
    };
    index.set(m.source_url, full);
    for (const size of Object.values(m.media_details?.sizes || {})) {
      if (size.source_url) index.set(size.source_url, full);
    }
  }
  return index;
}

const stripTags = (html) =>
  String(html)
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Nazwa pliku bez sufiksu rozmiaru WP, zsanityzowana pod repo. */
function assetName(url) {
  const base = decodeURIComponent(url.split('/').pop() || 'image.jpg');
  const ext = path.extname(base).toLowerCase() || '.jpg';
  const stem = path
    .basename(base, path.extname(base))
    .replace(/-\d+x\d+$/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return (stem || 'obraz') + ext;
}

const downloaded = new Map();

async function downloadImage(url, slug) {
  const key = `${slug}::${url}`;
  if (downloaded.has(key)) return downloaded.get(key);

  const dir = path.join(ASSETS, slug);
  const name = assetName(url);
  const dest = path.join(dir, name);
  const rel = `../../assets/blog/${slug}/${name}`;

  try {
    await fs.access(dest);
  } catch {
    const res = await fetch(url);
    if (!res.ok) {
      warn(`nie pobrano obrazka ${url} (HTTP ${res.status})`);
      return null;
    }
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
    console.log(`     v ${slug}/${name}`);
  }
  downloaded.set(key, rel);
  return rel;
}

/**
 * Pliki do pobrania podlinkowane w treści (np. checklista .xlsx) leżą
 * w /wp-content/uploads/. Po zdjęciu WordPressa ten katalog zniknie razem
 * z plikami, więc ściągamy je do repo i przepinamy odnośniki na /pliki/.
 */
async function localizeDownloads(doc, slug) {
  for (const link of doc.querySelectorAll('a[href*="/wp-content/uploads/"]')) {
    const href = link.getAttribute('href');
    // Obrazki obsługuje osobna ścieżka — tutaj tylko dokumenty i archiwa.
    if (/\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(href)) continue;

    const url = href.startsWith('http') ? href : new URL(href, 'https://web2seo.pl').href;
    const name = assetName(url);
    const dest = path.join(DOWNLOADS, name);

    try {
      await fs.access(dest);
    } catch {
      const res = await fetch(url);
      if (!res.ok) {
        warn(`${slug}: nie pobrano pliku ${url} (HTTP ${res.status}) — link zostaje bez zmian`);
        continue;
      }
      await fs.mkdir(DOWNLOADS, { recursive: true });
      await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
      console.log(`     v public/pliki/${name}`);
    }
    link.setAttribute('href', `/pliki/${name}`);
  }
}

/* ----------------------------------------------------------- czyszczenie DOM */

/**
 * Tresc z WP jest owinieta w warstwy Themify Buildera i zawiera wygenerowany
 * spis tresci (ez-toc). Zdejmujemy oba — spis tresci budujemy sami z naglowkow,
 * a wrappery nie niosa zadnej informacji.
 */
function cleanDom(document) {
  for (const el of document.querySelectorAll(
    '#ez-toc-container, .ez-toc-title-container, script, style, noscript'
  )) {
    el.remove();
  }
  // ez-toc opakowuje kazdy naglowek w <span class="ez-toc-section">
  for (const el of document.querySelectorAll('span.ez-toc-section, span.ez-toc-section-end')) {
    el.replaceWith(...el.childNodes);
  }
  // wrappery Themify — zdejmujemy warstwe, zostawiajac zawartosc
  const wrappers =
    '.themify_builder_content, .module_row, .row_inner, .module_column, .module, .tb_text_wrap, .tb-column';
  for (let pass = 0; pass < 8; pass++) {
    const nodes = document.querySelectorAll(wrappers);
    if (!nodes.length) break;
    for (const el of nodes) el.replaceWith(...el.childNodes);
  }
  // puste divy/spany, ktore nie niosa tresci ani mediow
  for (const el of document.querySelectorAll('div, span')) {
    if (!el.textContent.trim() && !el.querySelector('img, iframe')) el.remove();
  }
  return document;
}

/* ------------------------------------------------------------ HTML -> Markdown */

const escapeAttr = (s) => String(s).replace(/"/g, '&quot;');

function makeTurndown() {
  const td = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '_',
    strongDelimiter: '**',
    linkStyle: 'inlined',
  });
  td.use(gfm);

  // <b> to w WP zwykle pogrubienie wizualne, nie semantyka — normalizujemy do **
  td.addRule('bold', {
    filter: ['b'],
    replacement: (c) => (c.trim() ? `**${c.trim()}**` : ''),
  });

  // UWAGA: Turndown dokleja reguly na poczatek listy (unshift), wiec regula
  // dodana pozniej ma wyzszy priorytet. Ogolny fallback dla iframe'ow musi
  // zostac zarejestrowany PRZED bardziej szczegolowa regula YouTube.

  // iframe'y inne niz YouTube zglaszamy, zamiast po cichu gubic
  td.addRule('otherIframe', {
    filter: 'iframe',
    replacement: (_c, node) => {
      warn(`pominiety iframe: ${node.getAttribute('src')}`);
      return '';
    },
  });

  // YouTube -> komponent <YouTube>, zamiast surowego iframe'a w tresci
  td.addRule('youtube', {
    filter: (node) => node.nodeName === 'IFRAME' && /youtube/.test(node.getAttribute('src') || ''),
    replacement: (_c, node) => {
      const src = node.getAttribute('src') || '';
      const id = src.match(/embed\/([\w-]+)/)?.[1];
      const title = node.getAttribute('title') || '';
      return id ? `\n\n<YouTube id="${id}" title="${escapeAttr(title)}" />\n\n` : '';
    },
  });

  // Resztki <dl>/<dt>/<dd> (gdyby jakis element galerii nie mial obrazka)
  td.addRule('dtdd', {
    filter: ['dt', 'dd'],
    replacement: (c) => (c.trim() ? `${c.trim()}\n\n` : ''),
  });

  return td;
}

/* ------------------------------------------------------- zabezpieczenia MDX */

/** Nazwy elementow HTML, ktore w tych tekstach wystepuja jako przyklady w tresci. */
const HTML_TAG_NAMES =
  'h1|h2|h3|h4|h5|h6|p|div|span|a|title|meta|link|img|ul|ol|li|strong|em|b|i|br|hr|' +
  'head|body|html|script|style|table|tr|td|th|form|input|button|nav|header|footer|' +
  'section|article|aside|iframe|noscript|canonical|alt|href|main';

/**
 * MDX czyta plik jak JSX, wiec konstrukcje ktore w WordPressie byly zwyklym
 * tekstem (`<h1>`, `{`) wywrocilyby build. W artykulach o SEO nazwy znacznikow
 * pojawiaja sie w zdaniach naturalnie — zamieniamy je na `code`, co jest przy
 * okazji poprawniejsze semantycznie niz goly tekst w WP.
 *
 * Uwaga na kolejnosc: funkcje wolamy PRZED wstawieniem <Figure src={...} />,
 * inaczej zaescape'owalibysmy wlasny JSX.
 */
function escapeMdxHazards(md, slug) {
  let escaped = 0;

  const withTags = md.replace(
    new RegExp(String.raw`(\x60?)<(/?)(${HTML_TAG_NAMES})(\s[^<>\n]{0,80})?>(\x60?)`, 'gi'),
    (match, before, slash, tag, attrs, after) => {
      // juz w backtickach — zostawiamy jak jest
      if (before && after) return match;
      escaped += 1;
      return `\x60<${slash}${tag}${attrs ?? ''}>\x60`;
    }
  );

  // Pojedyncze klamry MDX potraktowalby jako wyrazenie JS.
  const withBraces = withTags.replace(/(?<!\\)([{}])/g, '\\$1');

  if (escaped) console.log(`     i ${slug}: ${escaped} x znacznik HTML w tresci -> <code>`);
  return withBraces;
}

/* ------------------------------------------------------------------ frontmatter */

/** Cudzyslowy w YAML: pojedyncze, z podwojeniem apostrofow wewnatrz. */
const yamlStr = (s) => `'${String(s).replace(/'/g, "''")}'`;

function decodeEntities(s) {
  return String(s)
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&#8216;|&#8217;/g, '’')
    .replace(/&#8220;|&#8221;/g, '”')
    .replace(/&#8230;|&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/* --------------------------------------------------------------------- glowna */

/**
 * Galerie WP (<dl class="gallery-item">) niosa podpis w <dd>, a atrybut alt
 * obrazka to zwykle nazwa pliku ("Zrzut ekranu 2025-03-22 083653"). Podpis jest
 * duzo lepszym tekstem alternatywnym, wiec zamieniamy caly <dl> na <Figure>
 * z zaimportowanym assetem — zachowujemy optymalizacje obrazkow w Astro
 * i dostajemy poprawna semantyke figure/figcaption.
 *
 * Zwraca liste figur; w DOM zostaje placeholder @@FIG:n@@ do podmiany po Turndownie.
 */
async function extractGalleries(doc, slug, mediaIndex) {
  const figures = [];
  for (const dl of doc.querySelectorAll('dl.gallery-item')) {
    const img = dl.querySelector('img');
    if (!img) continue;

    const src = img.getAttribute('src');
    const meta = mediaIndex.get(src);
    const rel = await downloadImage(meta?.url || src, slug);
    if (!rel) {
      dl.remove();
      continue;
    }

    const caption =
      decodeEntities(dl.querySelector('dd')?.textContent || '').trim() ||
      decodeEntities(dl.querySelector('a')?.getAttribute('title') || '').trim();
    const rawAlt = decodeEntities(img.getAttribute('alt') || '').trim();
    // alt zlozony wylacznie z nazwy zrzutu ekranu nie niesie informacji
    const altIsFilename = /^(zrzut ekranu|screenshot|img|dsc)[\s_-]*[\d\s:-]*$/i.test(rawAlt);
    const alt = altIsFilename || !rawAlt ? caption : rawAlt;

    if (!alt) warn(`${slug}: figura bez alt i bez podpisu -> ${rel}`);

    const n = figures.length + 1;
    figures.push({ n, rel, alt, caption });

    const placeholder = doc.createElement('p');
    placeholder.textContent = `@@FIG:${n}@@`;
    dl.replaceWith(placeholder);
  }
  return figures;
}

async function convert(item, { slug, category, mediaIndex, isPage }) {
  console.log(`\n> ${slug}`);
  const dom = new JSDOM(`<body>${item.content.rendered}</body>`);
  const doc = cleanDom(dom.window.document);

  const figures = await extractGalleries(doc, slug, mediaIndex);

  // pozostale obrazki (poza galeriami): podmiana miniatur na oryginaly + pobranie
  for (const img of doc.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (!src) {
      img.remove();
      continue;
    }
    const meta = mediaIndex.get(src);
    const rel = await downloadImage(meta?.url || src, slug);
    if (!rel) {
      img.remove();
      continue;
    }
    const alt = img.getAttribute('alt') || meta?.alt || '';
    if (!alt) warn(`${slug}: obrazek bez atrybutu alt -> ${rel}`);
    for (const attr of [...img.attributes].map((a) => a.name)) img.removeAttribute(attr);
    img.setAttribute('src', rel);
    img.setAttribute('alt', alt);

    // link opakowujacy obrazek prowadzi do pliku w wp-content — usuwamy
    const parent = img.parentElement;
    if (parent?.tagName === 'A' && /wp-content/.test(parent.getAttribute('href') || '')) {
      parent.replaceWith(img);
    }
  }

  await localizeDownloads(doc, slug);

  // linki wewnetrzne: absolutne -> wzgledne (dzialaja tez na preview)
  for (const a of doc.querySelectorAll('a[href^="https://web2seo.pl"]')) {
    a.setAttribute('href', a.getAttribute('href').replace('https://web2seo.pl', '') || '/');
  }
  // linki zewnetrzne: rel bezpieczenstwa
  for (const a of doc.querySelectorAll('a[href^="http"]')) {
    a.setAttribute('rel', 'noopener');
  }

  let md = makeTurndown().turndown(doc.body.innerHTML);
  md = md
    .replace(/ /g, ' ')
    .replace(/[ \t]+$/gm, '')
    // Znaki sterujace C1 (U+0080-U+009F) to slad po tresci zapisanej w WP
    // jako Windows-1252, a odczytanej jak UTF-8. W przegladarce renderuja sie
    // jako pusty prostokat. Przy okazji wycinamy znaki zerowej szerokosci.
    .replace(/[\u0080-\u009f\u200b-\u200d\ufeff\u00ad]/g, '')
    // Turndown wcina punkty listy trzema spacjami — normalizujemy do jednej
    .replace(/^(\s*)-\s{2,}/gm, '$1- ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // H1 zostaje w layoucie, nie w tresci — jesli WP go wstawil, degradujemy do H2
  md = md.replace(/^# (?!#)/gm, '## ');

  md = escapeMdxHazards(md, slug);

  // placeholdery galerii -> komponent <Figure>
  for (const f of figures) {
    const attrs = [`src={fig${f.n}}`, `alt=${JSON.stringify(f.alt)}`];
    if (f.caption) attrs.push(`caption=${JSON.stringify(f.caption)}`);
    const jsx = `<Figure ${attrs.join(' ')} />`;
    // Turndown escapuje @ na poczatku linii, stad opcjonalny backslash we wzorcu
    md = md.replace(new RegExp(String.raw`^\\?@@FIG:${f.n}@@$`, 'm'), () => jsx);
  }
  if (md.includes('@@FIG:')) warn(`${slug}: nie podmieniono wszystkich placeholderow galerii`);

  const title = decodeEntities(item.title.rendered);
  const yoastDesc = decodeEntities(item.yoast_head_json?.description || '').trim();
  const excerpt = decodeEntities(stripTags(item.excerpt?.rendered || '')).trim();
  let description = yoastDesc;
  if (!description) {
    description = excerpt.slice(0, 155).trim();
    warn(`${slug}: brak meta description w Yoast -> uzyto excerptu, DO KOREKTY`);
  }
  if (description.length > 160) warn(`${slug}: description ma ${description.length} znakow (>160)`);

  const fm = [
    '---',
    `title: ${yamlStr(title)}`,
    `description: ${yamlStr(description)}`,
    `pubDate: ${item.date.slice(0, 10)}`,
  ];
  if (item.modified?.slice(0, 10) !== item.date.slice(0, 10)) {
    fm.push(`updatedDate: ${item.modified.slice(0, 10)}`);
  }

  if (!isPage) {
    fm.push(`category: ${category}`);
    const fmedia = item._embedded?.['wp:featuredmedia']?.[0];
    if (fmedia?.source_url) {
      const rel = await downloadImage(fmedia.source_url, slug);
      if (rel) {
        fm.push(`cover: ${yamlStr(rel)}`);
        const alt = decodeEntities(fmedia.alt_text || '').trim() || title;
        if (!fmedia.alt_text) warn(`${slug}: cover bez alt w WP -> uzyto tytulu`);
        fm.push(`coverAlt: ${yamlStr(alt)}`);
      }
    } else {
      warn(`${slug}: brak obrazka wyrozniajacego`);
    }
    fm.push(`legacyUrl: ${yamlStr(new URL(item.link).pathname)}`);
  }
  fm.push('---', '');

  const importLines = [];
  if (md.includes('<YouTube')) importLines.push("import YouTube from '../../components/YouTube.astro';");
  if (figures.length) {
    importLines.push("import Figure from '../../components/Figure.astro';");
    for (const f of figures) importLines.push(`import fig${f.n} from '${f.rel}';`);
  }
  const imports = importLines.length ? importLines.join('\n') + '\n\n' : '';

  const out = path.join(isPage ? PAGES_OUT : BLOG_OUT, `${slug}.mdx`);
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(out, fm.join('\n') + imports + md + '\n', 'utf8');
  console.log(`  ok ${path.relative(ROOT, out)} (${md.length} znakow)`);
}

async function main() {
  console.log('Pobieranie danych z WordPressa...');
  const [posts, pages, categories, media] = await Promise.all([
    fetchCached('posts', `${WP}/posts?per_page=100&_embed=1`),
    fetchCached('pages', `${WP}/pages?per_page=100&_embed=1`),
    fetchCached('categories', `${WP}/categories?per_page=100`),
    fetchCached('media', `${WP}/media?per_page=100`),
  ]);
  console.log(
    `  ${posts.length} wpisow, ${pages.length} stron, ${categories.length} kategorii, ${media.length} plikow media`
  );

  const mediaIndex = buildMediaIndex(media);
  const catById = new Map(categories.map((c) => [c.id, c.slug]));

  for (const post of posts) {
    const category = catById.get(post.categories?.[0]);
    if (!category || category === 'uncategorized') {
      warn(`${post.slug}: brak sensownej kategorii (${post.categories}) — pomijam`);
      continue;
    }
    await convert(post, { slug: post.slug, category, mediaIndex, isPage: false });
  }

  // Migrujemy tylko strony tresciowe. Home i 404 maja wlasne szablony w src/pages.
  const WANTED_PAGES = new Set(['regulamin', 'polityka-prywatnosci']);
  for (const page of pages) {
    if (!WANTED_PAGES.has(page.slug)) continue;
    await convert(page, { slug: page.slug, mediaIndex, isPage: true });
  }

  console.log(`\n${'-'.repeat(60)}`);
  if (warnings.length) {
    console.log(`Migracja zakonczona z ${warnings.length} ostrzezeniami:`);
    for (const w of warnings) console.log(`  ! ${w}`);
  } else {
    console.log('Migracja zakonczona bez ostrzezen.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
