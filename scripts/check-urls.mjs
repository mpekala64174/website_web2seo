/**
 * Kontrola migracji: czy statyczny build odtwarza wszystkie adresy, które
 * serwował WordPress. Utrata choćby jednego URL-a to utrata pozycji, więc
 * ten test biegnie też w GitHub Actions przed wysłaniem plików na serwer.
 *
 *   node scripts/check-urls.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const CACHE = path.join(ROOT, '.migration-cache');

/** Rekurencyjnie zbiera adresy odpowiadające plikom index.html w dist/. */
async function collectUrls(dir, base = '') {
  const urls = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      urls.push(...(await collectUrls(path.join(dir, entry.name), `${base}/${entry.name}`)));
    } else if (entry.name === 'index.html') {
      urls.push(`${base}/`);
    }
  }
  return urls;
}

async function readCache(name) {
  return JSON.parse(await fs.readFile(path.join(CACHE, `${name}.json`), 'utf8'));
}

/**
 * Lista adresów ze starego WP. Gdy cache po migracji już nie istnieje,
 * odtwarzamy oczekiwania z samych treści w repo — kontrola działa dalej.
 */
async function expectedUrls() {
  try {
    const [posts, pages, categories] = await Promise.all([
      readCache('posts'),
      readCache('pages'),
      readCache('categories'),
    ]);
    const urls = new Set(['/']);
    for (const p of posts) urls.add(new URL(p.link).pathname);
    for (const c of categories) if (c.count > 0) urls.add(new URL(c.link).pathname);
    for (const p of pages) {
      if (['regulamin', 'polityka-prywatnosci'].includes(p.slug)) urls.add(new URL(p.link).pathname);
    }
    return { urls, source: 'cache WordPressa (.migration-cache)' };
  } catch {
    const urls = new Set(['/', '/regulamin/', '/polityka-prywatnosci/']);
    const blogDir = path.join(ROOT, 'src/content/blog');
    for (const file of await fs.readdir(blogDir)) {
      if (!/\.mdx?$/.test(file)) continue;
      const body = await fs.readFile(path.join(blogDir, file), 'utf8');
      const category = body.match(/^category:\s*(\S+)$/m)?.[1];
      if (!category) throw new Error(`${file}: brak pola category we frontmatterze`);
      urls.add(`/${category}/${file.replace(/\.mdx?$/, '')}/`);
      urls.add(`/${category}/`);
    }
    return { urls, source: 'frontmatter wpisów w repo' };
  }
}

const { urls: expected, source } = await expectedUrls();
const built = new Set(await collectUrls(DIST));

const missing = [...expected].filter((u) => !built.has(u)).sort();
const extra = [...built].filter((u) => !expected.has(u)).sort();

console.log(`Wzorzec adresów: ${source}`);
console.log(`Oczekiwano: ${expected.size} | zbudowano: ${built.size}`);

if (extra.length) console.log(`\nNowe adresy (spoza starego serwisu):\n  ${extra.join('\n  ')}`);

if (missing.length) {
  console.error(`\nBRAKUJE ${missing.length} adresów ze starego serwisu:\n  ${missing.join('\n  ')}`);
  console.error('\nKażdy brakujący adres to utracona pozycja w Google. Napraw przed deployem.');
  process.exit(1);
}

console.log('\nOK — wszystkie adresy ze starego serwisu mają odpowiednik w buildzie.');
