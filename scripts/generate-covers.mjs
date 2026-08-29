/**
 * Generuje okładki wpisów: jednolity kolor kategorii, tytuł, sygnatura.
 * Zastępuje gradientowe grafiki przeniesione z WordPressa, w których każdy
 * wpis wyglądał tak samo, niezależnie od tematu.
 *
 *   node scripts/generate-covers.mjs             # wszystkie wpisy
 *   node scripts/generate-covers.mjs <slug>      # jeden wpis
 *   node scripts/generate-covers.mjs --clean     # usuń osierocone stare okładki
 *
 * Skrypt uruchamiamy lokalnie — pliki wynikowe trafiają do repo, więc build
 * w CI ich nie potrzebuje. Renderowanie tekstu robi sharp przez librsvg, czyli
 * korzysta z fontów systemowych; stąd rodzina z fallbackami zamiast Intera,
 * którego serwis używa w przeglądarce.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { CATEGORIES } from '../src/consts.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const BLOG = path.join(ROOT, 'src/content/blog');
const ASSETS = path.join(ROOT, 'src/assets/blog');

const WIDTH = 1280;
const HEIGHT = 720;
const PAD = 88;
const FONTS = 'Segoe UI, Inter, DejaVu Sans, Liberation Sans, Arial, sans-serif';

const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

const escapeXml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Zawijanie tekstu na oko: librsvg nie zwraca metryk, więc szacujemy szerokość
 * znaku na 0,52 rozmiaru fontu — dla Segoe UI Bold i polskich tekstów wychodzi
 * to z zapasem. Zmniejszamy stopień pisma, dopóki tytuł nie zmieści się
 * w trzech wierszach.
 */
function layoutTitle(title) {
  const maxWidth = WIDTH - PAD * 2;

  for (const fontSize of [76, 68, 60, 54, 48]) {
    const charsPerLine = Math.floor(maxWidth / (fontSize * 0.52));
    const lines = [];
    let current = '';

    for (const word of title.split(/\s+/)) {
      if (!current) {
        current = word;
      } else if ((current + ' ' + word).length <= charsPerLine) {
        current += ' ' + word;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);

    if (lines.length <= 3) return { lines, fontSize };
  }

  // Tytuł dłuższy niż limit ze schematu kolekcji nie powinien się zdarzyć,
  // ale gdyby przeszedł — przycinamy zamiast rozjeżdżać grafikę.
  return { lines: [title.slice(0, 60) + '…'], fontSize: 48 };
}

function buildSvg({ title, categoryName, color }) {
  const { lines, fontSize } = layoutTitle(title);
  const lineHeight = fontSize * 1.22;
  const blockHeight = lines.length * lineHeight;
  const firstBaseline = (HEIGHT - blockHeight) / 2 + fontSize * 0.85;

  const titleText = lines
    .map(
      (line, i) =>
        `<text x="${PAD}" y="${firstBaseline + i * lineHeight}" font-family="${FONTS}" ` +
        `font-size="${fontSize}" font-weight="800" fill="#ffffff">${escapeXml(line)}</text>`
    )
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${color}"/>
  <rect x="0" y="0" width="${WIDTH}" height="10" fill="#0f172a"/>
  <text x="${PAD}" y="${PAD + 18}" font-family="${FONTS}" font-size="26" font-weight="700"
        letter-spacing="4" fill="#ffffff" opacity="0.85">${escapeXml(categoryName.toUpperCase())}</text>
  ${titleText}
  <rect x="${PAD}" y="${HEIGHT - 132}" width="88" height="8" fill="#ffffff"/>
  <text x="${PAD}" y="${HEIGHT - 74}" font-family="${FONTS}" font-size="28" font-weight="700"
        fill="#ffffff" opacity="0.9">Web2SEO</text>
</svg>`;
}

/** Minimalny parser frontmattera — wystarczy do pól, które tu czytamy. */
function readFrontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error('brak frontmattera');
  const data = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([a-zA-Z]+):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1).replace(/''/g, "'");
    data[kv[1]] = value;
  }
  return { data, block: match[0], body: source.slice(match[0].length) };
}

const yamlStr = (s) => `'${String(s).replace(/'/g, "''")}'`;

function setField(block, key, value) {
  const line = `${key}: ${yamlStr(value)}`;
  const re = new RegExp(`^${key}:.*$`, 'm');
  if (re.test(block)) return block.replace(re, line);
  // brakujące pole dokładamy tuż przed zamykającym ---
  return block.replace(/\n---\n$/, `\n${line}\n---\n`);
}

async function main() {
  const args = process.argv.slice(2);
  const clean = args.includes('--clean');
  const only = args.find((a) => !a.startsWith('--'));

  const files = (await fs.readdir(BLOG)).filter((f) => /\.mdx?$/.test(f));
  const stillUsed = new Set();
  const previousCovers = new Set();
  let generated = 0;

  for (const file of files) {
    const slug = file.replace(/\.mdx?$/, '');
    const full = path.join(BLOG, file);
    const source = await fs.readFile(full, 'utf8');
    const { data, block, body } = readFrontmatter(source);

    if (data.cover) previousCovers.add(path.resolve(BLOG, data.cover));
    if (only && slug !== only) {
      if (data.cover) stillUsed.add(path.resolve(BLOG, data.cover));
      continue;
    }

    const category = CATEGORY_BY_SLUG.get(data.category);
    if (!category) {
      console.warn(`  ! ${slug}: nieznana kategoria "${data.category}" — pomijam`);
      if (data.cover) stillUsed.add(path.resolve(BLOG, data.cover));
      continue;
    }

    const svg = buildSvg({
      title: data.title,
      categoryName: category.name,
      color: category.color,
    });

    const dir = path.join(ASSETS, slug);
    await fs.mkdir(dir, { recursive: true });
    const dest = path.join(dir, 'okladka.jpg');
    await sharp(Buffer.from(svg)).jpeg({ quality: 90, mozjpeg: true }).toFile(dest);

    const rel = `../../assets/blog/${slug}/okladka.jpg`;
    let updated = setField(block, 'cover', rel);
    updated = setField(updated, 'coverAlt', data.title);
    await fs.writeFile(full, updated + body, 'utf8');

    stillUsed.add(path.resolve(dest));
    generated += 1;
    console.log(`  ok ${slug} (${category.name}, ${category.color})`);
  }

  console.log(`\nWygenerowano okładek: ${generated}`);

  // Stare grafiki, do których nie prowadzi już żadne frontmatter.
  const orphans = [...previousCovers].filter((p) => !stillUsed.has(p));
  if (!orphans.length) return;

  console.log(`\nOsierocone stare okładki (${orphans.length}):`);
  for (const file of orphans) console.log(`  ${path.relative(ROOT, file)}`);

  if (clean) {
    for (const file of orphans) await fs.rm(file, { force: true });
    console.log('\nUsunięto. Oryginały zostają w historii gita.');
  } else {
    console.log('\nUruchom z --clean, żeby je usunąć.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
