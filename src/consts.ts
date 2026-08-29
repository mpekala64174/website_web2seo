/** Jedno źródło prawdy dla danych serwisu, autora i nawigacji. */

export const SITE = {
  url: 'https://web2seo.pl',
  name: 'Web2SEO',
  title: 'Web2SEO – Blog o SEO dla pozycjonerów',
  description:
    'Blog o SEO dla pozycjonerów. Praktyczne materiały o copywritingu, link buildingu, narzędziach SEO, technicznym SEO i strategii pozycjonowania.',
  lang: 'pl-PL',
  locale: 'pl_PL',
} as const;

export const AUTHOR = {
  name: 'Marcel Pękala',
  jobTitle: 'Specjalista SEO',
  url: 'https://marcelpekala.pl/',
  email: 'seo@feb.net.pl',
  sameAs: [
    'https://marcelpekala.pl/',
    'https://www.linkedin.com/in/marcel-pekala-seo-specialist/',
  ],
} as const;

/**
 * Kategorie odwzorowują taksonomię z WordPressa — slug jest częścią adresu
 * (`/{slug}/{wpis}/`), więc nie wolno go zmieniać bez przekierowań.
 *
 * `description` i `intro` powstały przy migracji (WordPress nie miał opisów
 * kategorii) — to teksty do redakcyjnej korekty.
 *
 * Każda kategoria ma własny kolor. `color` służy metatagom i danym
 * strukturalnym; w warstwie wizualnej działa klasa `.cat-<slug>`
 * z `src/styles/global.css`, która ustawia zmienną `--cat` — nazw klas
 * Tailwinda nie da się składać dynamicznie, więc kolor wchodzi do CSS
 * zmienną, a nie utilitką.
 *
 * Wszystkie kolory przechodzą WCAG AA z białym tekstem (kontrast 5,2–7,1:1),
 * co jest warunkiem czytelności pełnych bloków koloru.
 */
export const CATEGORIES = [
  {
    slug: 'copywriting',
    /** czerwony #b91c1c — kontrast z bielą sprawdzony pod WCAG AA */
    color: '#b91c1c',
    name: 'Copywriting',
    description:
      'Copywriting SEO w praktyce – jak pisać teksty, które czyta człowiek, a docenia wyszukiwarka.',
    intro:
      'Tworzenie treści pod wyszukiwarki to coś więcej niż upychanie fraz kluczowych. Zebrane tu materiały pokazują, czego oczekują wydawcy, jak rozpoznać tekst z AI i jak pisać, żeby treść realnie pracowała na widoczność.',
  },
  {
    slug: 'link-building',
    /** zielony #047857 — kontrast z bielą sprawdzony pod WCAG AA */
    color: '#047857',
    name: 'Link building',
    description:
      'Budowanie profilu linków bez łamania wytycznych Google – strategie, ryzyka i bezpieczne źródła odnośników.',
    intro:
      'Linki wciąż są jednym z filarów pozycjonowania, ale sposób ich pozyskiwania decyduje o tym, czy strona zyska, czy oberwie filtrem. Tu znajdziesz materiały o bezpiecznym link buildingu.',
  },
  {
    slug: 'narzedzia-seo',
    /** pomarańczowy #c2410c — kontrast z bielą sprawdzony pod WCAG AA */
    color: '#c2410c',
    name: 'Narzędzia SEO',
    description:
      'Narzędzia SEO i AI w codziennej pracy pozycjonera – przeglądy, instrukcje i konkretne zastosowania.',
    intro:
      'Dobre narzędzie skraca pracę o godziny. W tej kategorii opisuję rozwiązania, z których korzystam na co dzień – od modeli GPT po klasyczne narzędzia analityczne.',
  },
  {
    slug: 'strategia-seo',
    /** niebieski #1d4ed8 — kontrast z bielą sprawdzony pod WCAG AA */
    color: '#1d4ed8',
    name: 'Strategia SEO',
    description:
      'Strategia pozycjonowania – priorytety, aktualizacje algorytmu Google i planowanie działań SEO.',
    intro:
      'SEO to gra o zasoby: czas, budżet i uwagę. Materiały w tej kategorii pomagają zdecydować, na czym skupić się w pierwszej kolejności i jak reagować na zmiany po stronie Google.',
  },
  {
    slug: 'techniczne-seo',
    /** fioletowy #6d28d9 — kontrast z bielą sprawdzony pod WCAG AA */
    color: '#6d28d9',
    name: 'Techniczne SEO',
    description:
      'Techniczne SEO – audyty, indeksacja, struktura treści i wszystko, co dzieje się pod maską strony.',
    intro:
      'Zanim treść zacznie rankować, musi zostać poprawnie odnaleziona i zrozumiana przez wyszukiwarkę. Ta kategoria zbiera materiały o technicznej stronie pozycjonowania.',
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

export const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function categoryName(slug: string): string {
  return CATEGORY_BY_SLUG.get(slug as CategorySlug)?.name ?? slug;
}

export function categoryColor(slug: string): string {
  return CATEGORY_BY_SLUG.get(slug as CategorySlug)?.color ?? '#1d4ed8';
}

/**
 * Klasa ustawiająca `--cat` dla poddrzewa. Zakładamy ją na element nadrzędny,
 * a dzieci sięgają po kolor przez `bg-(--cat)`, `text-(--cat)` itd.
 */
export function categoryColorClass(slug: string): string {
  return `cat-${slug}`;
}

export const NAV = CATEGORIES.map((c) => ({
  href: `/${c.slug}/`,
  label: c.name,
  slug: c.slug,
}));

export const LEGAL_NAV = [
  { href: '/regulamin/', label: 'Regulamin' },
  { href: '/polityka-prywatnosci/', label: 'Polityka prywatności' },
] as const;
