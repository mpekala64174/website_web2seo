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

/**
 * Dane autora. Źródłem merytorycznym jest profil marcelpekala.pl — stamtąd
 * pochodzą biogram, przebieg pracy, certyfikaty i profile społecznościowe.
 * Wszystko, co widać na `/author/marcel-pekala/`, oraz encja `Person`
 * w danych strukturalnych bierze się z tego jednego obiektu.
 */
export const AUTHOR = {
  name: 'Marcel Pękala',
  jobTitle: 'Specjalista SEO',
  /** Strona autorska na tym serwisie — kanoniczny adres encji Person. */
  profileUrl: '/author/marcel-pekala/',
  /** Prywatna witryna autora — profil zawodowy poza blogiem. */
  url: 'https://marcelpekala.pl/',
  email: 'seo@feb.net.pl',
  location: 'Rzeszów',
  tagline:
    'Pomagam sklepom internetowym rosnąć w Google, poprawiam UX i zamieniam kliknięcia w sprzedaż.',
  /** Krótki podpis pod wpisami — jedno zdanie, bez rozwijania biogramu. */
  short:
    'Specjalista SEO z Rzeszowa. Od 2021 roku pozycjonuje sklepy internetowe i pisze o pozycjonowaniu z perspektywy codziennej pracy nad widocznością stron.',
  bio: [
    'Od 2021 roku pracuję z firmami e-commerce, łącząc SEO z analizą zachowań użytkowników. Zaczynałem od prowadzenia portali tematycznych i to tam przekonałem się, jak mocno architektura treści decyduje o widoczności w wyszukiwarce.',
    'Pracuję według jednej zasady: ruch bez sprzedaży to koszt. Zanim zaproponuję zmiany, sprawdzam intencję wyszukiwania i to, co dzieje się z użytkownikiem po wejściu na stronę — dlatego SEO łączę z UX i optymalizacją konwersji, a decyzje opieram na danych, nie na przeczuciu.',
    'Na Web2SEO opisuję to, co sprawdziłem w praktyce: copywriting, link building, narzędzia, techniczne SEO i strategię. Bez teorii oderwanej od wyników.',
  ],
  employer: {
    name: 'Fabryka e-biznesu',
    role: 'Specjalista SEO',
  },
  /** Liczby z profilu zawodowego — na stronie autora budują kontekst doświadczenia. */
  stats: [
    { value: '5+', label: 'lat w marketingu internetowym' },
    { value: '60+', label: 'zoptymalizowanych sklepów' },
    { value: '200+', label: 'firm rocznie korzysta z rekomendacji' },
    { value: '1000+', label: 'fraz w TOP 10 w jednym projekcie' },
  ],
  /** Obszary kompetencji; trafiają też do `knowsAbout` w danych strukturalnych. */
  expertise: [
    {
      name: 'Techniczne SEO',
      description: 'Indeksacja, Core Web Vitals i dane strukturalne — fundament, bez którego treść nie zadziała.',
    },
    {
      name: 'SEO dla e-commerce',
      description: 'Katalogi z tysiącami SKU: kategorie, filtry, paginacja i kanibalizacja fraz.',
    },
    {
      name: 'Content i semantyka',
      description: 'Topical authority, encje i embeddingi — budowanie tematycznej autorytatywności serwisu.',
    },
    {
      name: 'UX i CRO',
      description: 'Analiza barier konwersji i testy A/B, żeby ruch z wyszukiwarki zamieniał się w sprzedaż.',
    },
    {
      name: 'Analityka',
      description: 'GA4, Google Search Console, Ahrefs i Senuto — dane zamiast domysłów.',
    },
    {
      name: 'Automatyzacja',
      description: 'Python, własne skrypty i agenci AI do powtarzalnej części pracy nad widocznością.',
    },
  ],
  experience: [
    {
      period: '2023 – obecnie',
      role: 'Specjalista SEO',
      company: 'Fabryka e-biznesu',
      description:
        'Pozycjonowanie sklepów internetowych i wsparcie sprzedaży online dla firm z różnych branż.',
    },
    {
      period: '2021 – 2023',
      role: 'Młodszy specjalista SEO',
      company: 'KAMLEGIT',
      description:
        'Prowadzenie portali tematycznych — praktyczna nauka wpływu architektury treści na widoczność.',
    },
  ],
  certificates: [
    { name: 'Google Business Profile Specialist', issuer: 'Localo' },
    { name: 'Local SEO Fundamentals Specialist', issuer: 'Localo' },
    { name: 'On-Page Local SEO Specialist', issuer: 'Localo' },
    /* Wystawca nie jest podany na profilu autora — zostaje sama nazwa. */
    { name: 'Certyfikat Umiejętności Jutra AI', issuer: '' },
  ],
  /** Profile publiczne — kolejność ta sama na stronie autora i w `sameAs`. */
  profiles: [
    { label: 'marcelpekala.pl', href: 'https://marcelpekala.pl/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/marcel-pekala-seo-specialist/' },
    { label: 'Facebook', href: 'https://www.facebook.com/PekalaMarcel' },
    { label: 'Pinterest', href: 'https://pl.pinterest.com/pekalamarcel/' },
    { label: 'Reddit', href: 'https://www.reddit.com/user/marcel-pekala-seo/' },
  ],
} as const;

/** `sameAs` dla encji Person — te same profile co na stronie autora. */
export const AUTHOR_SAME_AS = AUTHOR.profiles.map((p) => p.href);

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
