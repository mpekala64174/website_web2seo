/**
 * Audyt gotowego builda: martwe linki wewnętrzne, braki w metadanych,
 * obrazki bez alt. Uruchamiany po `npm run build`, także w CI.
 *
 *   node scripts/audit-build.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

const problems = [];
const note = (file, message) => problems.push(`${file}: ${message}`);

async function walk(dir) {
  const files = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

const allFiles = await walk(DIST);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

/** Zbiór adresów, które build faktycznie serwuje. */
const served = new Set();
for (const file of allFiles) {
  const rel = '/' + path.relative(DIST, file).split(path.sep).join('/');
  served.add(rel);
  if (rel.endsWith('/index.html')) served.add(rel.replace(/index\.html$/, ''));
}

for (const file of htmlFiles) {
  const rel = '/' + path.relative(DIST, file).split(path.sep).join('/');
  const html = await fs.readFile(file, 'utf8');

  // --- metadane ---
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  if (!title) note(rel, 'brak <title>');
  else if (title.length > 65) note(rel, `<title> ma ${title.length} znaków (>65, Google utnie)`);

  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!description) note(rel, 'brak meta description');

  if (!/<link rel="canonical"/.test(html)) note(rel, 'brak canonical');
  if (!/<html lang="pl"/.test(html)) note(rel, 'brak lang="pl" na <html>');

  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) note(rel, `${h1Count} nagłówków H1 (powinien być dokładnie 1)`);

  if (!/application\/ld\+json/.test(html)) note(rel, 'brak danych strukturalnych JSON-LD');

  // --- obrazki bez alt ---
  for (const tag of html.match(/<img\b[^>]*>/g) ?? []) {
    if (!/\balt=/.test(tag)) note(rel, `<img> bez atrybutu alt: ${tag.slice(0, 90)}`);
  }

  // --- linki wewnętrzne ---
  const anchors = html.match(/href="(\/[^"#]*)"/g) ?? [];
  for (const anchor of anchors) {
    const href = anchor.slice(6, -1);
    if (href.startsWith('//')) continue;
    const target = href.endsWith('/') ? `${href}index.html` : href;
    if (!served.has(target) && !served.has(href)) note(rel, `martwy link wewnętrzny: ${href}`);
  }

  // --- kotwice w obrębie strony ---
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const match of html.matchAll(/href="#([^"]+)"/g)) {
    if (!ids.has(match[1])) note(rel, `kotwica bez celu: #${match[1]}`);
  }
}

// --- pliki, których deploy nie może zgubić ---
for (const required of ['/index.html', '/404.html', '/sitemap-index.xml', '/rss.xml', '/.htaccess', '/robots.txt']) {
  if (!served.has(required)) note('build', `brak pliku ${required}`);
}

console.log(`Przeskanowano ${htmlFiles.length} stron HTML, ${allFiles.length} plików w dist/.`);

if (problems.length) {
  console.error(`\nZnaleziono ${problems.length} problemów:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log('OK — brak martwych linków, metadane kompletne.');
