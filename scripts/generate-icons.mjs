/**
 * Generuje bitmapowe ikony z favicon.svg. Uruchamiane ręcznie (`npm run icons`)
 * — pliki wynikowe trafiają do repo, więc build produkcyjny ich nie potrzebuje.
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

// Obraz Open Graph dla stron bez okładki (strona główna, kategorie, 404).
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="55%" stop-color="#152449"/>
      <stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="80" y="470" width="86" height="6" rx="3" fill="#f6821f"/>
  <text x="80" y="250" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="42"
        font-weight="700" fill="#93c5fd" letter-spacing="6">WEB2SEO</text>
  <text x="80" y="360" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="76"
        font-weight="800" fill="#ffffff">Blog o SEO</text>
  <text x="80" y="440" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="76"
        font-weight="800" fill="#ffffff">dla pozycjonerów</text>
  <text x="80" y="540" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="30"
        fill="#cbd5e1">web2seo.pl</text>
</svg>`;

await fs.mkdir(path.join(PUBLIC, 'og'), { recursive: true });
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC, 'og/default.png'));
console.log('ok public/og/default.png (1200x630)');
