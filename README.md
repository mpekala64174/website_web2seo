# web2seo.pl

Statyczny serwis **Web2SEO – Blog o SEO dla pozycjonerów**, zastępujący dotychczasowego WordPressa.

**Stack:** Astro 5 + MDX (content collections) + Tailwind CSS 4 · `output: static` · bez CMS-a, treści w repo
**Hosting:** obecny hosting FTP · **Deploy:** GitHub Actions → FTP po każdym pushu do `main`

---

## Zanim pierwszy deploy ruszy — uzupełnij sekrety

Workflow startuje przy pierwszym pushu do `main` i **wysyła build prosto na produkcję**.
Bez uzupełnionych sekretów zakończy się błędem (i nic nie ruszy na serwerze) — to celowe.

`Settings → Secrets and variables → Actions`:

| Rodzaj   | Nazwa            | Wartość                                                     |
| -------- | ---------------- | ----------------------------------------------------------- |
| Secret   | `FTP_SERVER`     | host FTP, np. `h28.seohost.pl`                               |
| Secret   | `FTP_USERNAME`   | login FTP                                                    |
| Secret   | `FTP_PASSWORD`   | hasło FTP                                                    |
| Variable | `FTP_TARGET_DIR` | katalog docelowy, **z ukośnikiem na końcu**, np. `/domains/web2seo.pl/public_html/` |
| Variable | `FTP_PROTOCOL`   | opcjonalnie, domyślnie `ftps`                                |
| Variable | `FTP_PORT`       | opcjonalnie, domyślnie `21`                                  |

Chcesz najpierw zobaczyć stronę pod adresem testowym? Ustaw `FTP_TARGET_DIR`
na `/domains/web2seo.pl/public_html/new/`, obejrzyj `web2seo.pl/new/`, a potem
zmień zmienną na katalog główny i puść deploy ponownie.

### Co się stanie z WordPressem

Deploy **nie kasuje** plików z serwera (`dangerous-clean-slate: false`). Po pierwszym
wdrożeniu obok siebie leżą nowe pliki statyczne i stary WordPress, ale:

- `DirectoryIndex index.html` w `public/.htaccess` sprawia, że Apache podaje nasz
  `index.html`, a nie `index.php` WordPressa,
- wykonywanie plików `.php` jest zablokowane,
- `/wp-admin/`, `/wp-login.php`, `/wp-includes/`, `/wp-json/` i `xmlrpc.php`
  przekierowują na stronę główną,
- `/wp-content/uploads/` **zostaje dostępne** — stare adresy obrazków bywają
  zaindeksowane w Google Grafika, więc nie kasujemy ich 301-ką na stronę główną.

Gdy potwierdzisz, że nowy serwis działa, usuń resztki WordPressa z hostingu ręcznie
(pliki `wp-*`, katalog `wp-includes`, bazę danych). Uploady zostaw albo przenieś
świadomie — obrazki użyte we wpisach są już w repo.

---

## Praca lokalna

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # astro check + build -> dist/
npm run preview    # podgląd zbudowanych plików
```

Pomocnicze:

```bash
npm run check:urls # czy build odtwarza wszystkie adresy ze starego WordPressa
npm run audit      # martwe linki, braki w metadanych, obrazki bez alt
npm run icons      # regeneracja apple-touch-icon.png i og/default.png z favicon.svg
```

`npm run build` i tak wywołuje `astro check`, więc błąd typów zatrzyma build.
W CI dodatkowo biegną `check:urls` i `audit` — dopiero po nich rusza FTP.

---

## Struktura

```
src/
  content/
    blog/            12 wpisów (.mdx) — jeden plik = jeden wpis
    pages/           regulamin, polityka prywatności
  assets/blog/<slug>/  obrazki wpisu (optymalizowane przez Astro w czasie builda)
  components/        Header, Footer, PostCard, Figure, YouTube, Schema, TOC…
  layouts/           BaseLayout, BlogPostLayout, PageLayout
  pages/             trasy (patrz niżej)
  plugins/           remark: identyfikatory nagłówków w ASCII
  consts.ts          dane serwisu, autor, kategorie, nawigacja
  content.config.ts  schematy kolekcji (walidowane przy każdym buildzie)
public/
  .htaccess          przekierowania, cache, nagłówki bezpieczeństwa
  pliki/             materiały do pobrania linkowane z wpisów
scripts/
  migrate-wp.mjs     import treści z WordPressa (jednorazowy, idempotentny)
  check-urls.mjs     kontrola parytetu adresów
  audit-build.mjs    audyt gotowego builda
  generate-icons.mjs ikony i grafika OG
```

### Adresy

Struktura URL została zachowana **1:1** ze starego serwisu — to warunek utrzymania pozycji.

| Adres                        | Plik                              |
| ---------------------------- | --------------------------------- |
| `/`                          | `src/pages/index.astro`           |
| `/{kategoria}/`              | `src/pages/[category]/index.astro` |
| `/{kategoria}/{wpis}/`       | `src/pages/[category]/[slug].astro` |
| `/regulamin/`                | `src/pages/regulamin.astro`       |
| `/polityka-prywatnosci/`     | `src/pages/polityka-prywatnosci.astro` |
| `/404.html`, `/rss.xml`, `/sitemap-index.xml` | generowane automatycznie |

Kategoria wpisu wynika z pola `category` we frontmatterze, a slug z nazwy pliku.
**Zmiana nazwy pliku lub kategorii zmienia adres wpisu** — jeśli musisz to zrobić,
dopisz przekierowanie 301 w `public/.htaccess`.

---

## Dodanie wpisu

Nowy plik `src/content/blog/moj-wpis.mdx`:

```mdx
---
title: 'Tytuł wpisu'
description: 'Meta description, 40–165 znaków — trafia do wyniku w Google.'
pubDate: 2026-01-15
# updatedDate: 2026-02-01
category: techniczne-seo   # copywriting | link-building | narzedzia-seo | strategia-seo | techniczne-seo
cover: '../../assets/blog/moj-wpis/okladka.jpg'
coverAlt: 'Opis okładki dla czytników ekranu'
---

Pierwszy akapit.

## Nagłówek drugiego stopnia
```

Zasady, które wymusza schemat (`src/content.config.ts`) — build padnie, jeśli ich złamiesz:

- `title` maks. 100 znaków, `description` 40–165 znaków,
- `category` musi być jedną z pięciu istniejących kategorii,
- `cover` to ścieżka względna do pliku w `src/assets/` (nie URL) — Astro
  wygeneruje warianty WebP/AVIF i wymiary, więc obrazki nie powodują CLS.

W treści `<h1>` należy do layoutu — w MDX zaczynaj od `##`.
Obrazek z podpisem: `<Figure src={img} alt="…" caption="…" />` (plik importujesz na górze).
Wideo: `<YouTube id="…" />`.

Nową kategorię dodaje się w `src/consts.ts` (tablica `CATEGORIES`) — pojawi się
automatycznie w nawigacji, stopce, na stronie głównej i dostanie własną stronę.

---

## Migracja z WordPressa

`scripts/migrate-wp.mjs` pobiera treści z REST API starego serwisu i zapisuje je jako MDX:
zdejmuje wrappery Themify Buildera i spis treści ez-toc, ściąga obrazki w pełnych
rozmiarach (WP podmieniał je w treści na miniatury `-300x200`), zamienia galerie
na `<figure>` z podpisem, przenosi pliki do pobrania do `public/pliki/`
i escapuje konstrukcje, które MDX wziąłby za JSX.

```bash
npm run migrate              # z lokalnego cache, jeśli istnieje
node scripts/migrate-wp.mjs --refresh   # wymuś ponowne pobranie z API
```

> **Uwaga:** skrypt **nadpisuje** pliki w `src/content/`. Po migracji źródłem
> prawdy są pliki `.mdx` w repo — ręczne poprawki (lepsze `alt`, meta description)
> przepadną przy ponownym uruchomieniu. Skrypt zostaje w repo jako dokumentacja
> tego, skąd wzięły się treści, i na wypadek gdyby trzeba było coś dociągnąć,
> zanim WordPress zniknie z serwera.

---

## Znane decyzje

- **Astro 5, nie 7.** Wersja zgodna z założeniami projektu i z repo
  `website_marcelpekala.pl`. `npm audit` pokazuje ostrzeżenia dla Astro ≤ 7.0.9 —
  dotyczą one XSS-ów w renderowaniu dynamicznym i SSR, których ten serwis
  (`output: static`, zero danych od użytkownika) nie używa. `sharp` podbity
  przez `overrides` do wersji bez CVE.
- **Vite przypięty do 6.x** przez `overrides` — `@tailwindcss/vite` ciągnął
  własną, nowszą kopię, przez co `astro check` zgłaszał konflikt typów.
- **Bez `@tailwindcss/typography`.** Style treści (`.prose`) są napisane ręcznie
  w `src/styles/global.css` — mniej zależności i pełna kontrola nad rytmem tekstu.
- **Zero JavaScriptu po stronie klienta.** Menu mobilne to `<details>`, spis
  treści to zwykłe kotwice. Strona działa z wyłączonym JS.
- **Identyfikatory nagłówków w ASCII** (`#jak-wyglada-przeglad-od-ai`) — tak jak
  generowała je wtyczka ez-toc, żeby stare linki z kotwicą nadal działały.
