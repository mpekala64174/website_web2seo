/**
 * Generuje bitmapowe ikony z favicon.svg oraz domyślną grafikę Open Graph.
 * Uruchamiane ręcznie (`npm run icons`) — pliki wynikowe trafiają do repo,
 * więc build produkcyjny ich nie potrzebuje.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC = path.join(ROOT, 'public');

const svg = await fs.readFile(path.join(PUBLIC, 'favicon.svg'));

await sharp(svg, { density: 384 })
  .resize(180, 180)
  .png({ compressionLevel: 9 })
  .toFile(path.join(PUBLIC, 'apple-touch-icon.png'));
console.log('ok public/apple-touch-icon.png (180x180)');

/**
 * Grafika Open Graph dla stron bez własnej okładki (główna, kategorie, 404).
 * Płaskie bloki koloru, zero gradientów i zaokrągleń — ten sam język
 * wizualny co serwis. Pasek u dołu powtarza kolory pięciu kategorii.
 */
const CATEGORY_COLORS = ['#b91c1c', '#047857', '#c2410c', '#1d4ed8', '#6d28d9'];
const barWidth = 1200 / CATEGORY_COLORS.length;

const bars = CATEGORY_COLORS.map(
  (color, i) => `<rect x="${i * barWidth}" y="606" width="${barWidth}" height="24" fill="${color}"/>`
).join('\n  ');

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0f172a"/>
  <rect x="80" y="96" width="72" height="72" fill="#2563eb"/>
  <text x="116" y="148" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="36"
        font-weight="800" fill="#ffffff" text-anchor="middle">W2</text>
  <text x="176" y="148" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="36"
        font-weight="800" fill="#ffffff">Web2SEO</text>
  <text x="80" y="300" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="76"
        font-weight="800" fill="#ffffff">Blog o SEO</text>
  <text x="80" y="384" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="76"
        font-weight="800" fill="#ffffff">dla pozycjonerów</text>
  <rect x="80" y="428" width="96" height="8" fill="#f6821f"/>
  <text x="80" y="500" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="28"
        fill="#cbd5e1">Copywriting · Link building · Narzędzia · Techniczne · Strategia</text>
  ${bars}
</svg>`;

await fs.mkdir(path.join(PUBLIC, 'og'), { recursive: true });
await sharp(Buffer.from(og))
  .png({ compressionLevel: 9 })
  .toFile(path.join(PUBLIC, 'og/default.png'));
console.log('ok public/og/default.png (1200x630)');
