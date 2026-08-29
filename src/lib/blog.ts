import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES } from '../consts';

export type Post = CollectionEntry<'blog'>;

/** Szkice publikujemy tylko w `astro dev`. */
const isVisible = (post: Post) => import.meta.env.DEV || !post.data.draft;

/** Wszystkie widoczne wpisy, od najnowszego. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', isVisible);
  return posts.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

export async function getPostsByCategory(slug: string): Promise<Post[]> {
  return (await getPosts()).filter((p) => p.data.category === slug);
}

/** Wpisy pogrupowane w kolejności kategorii z `consts.ts`; puste kategorie odpadają. */
export async function getPostsGroupedByCategory() {
  const posts = await getPosts();
  return CATEGORIES.map((category) => ({
    category,
    posts: posts.filter((p) => p.data.category === category.slug),
  })).filter((group) => group.posts.length > 0);
}

/**
 * Wpisy powiązane: najpierw z tej samej kategorii, a gdy jest ich za mało —
 * uzupełniamy najnowszymi z całego bloga, żeby sekcja nigdy nie świeciła pustką.
 */
export async function getRelatedPosts(current: Post, limit = 3): Promise<Post[]> {
  const posts = (await getPosts()).filter((p) => p.id !== current.id);
  const sameCategory = posts.filter((p) => p.data.category === current.data.category);
  const rest = posts.filter((p) => p.data.category !== current.data.category);
  return [...sameCategory, ...rest].slice(0, limit);
}

/**
 * Polska odmiana rzeczownika po liczebniku: 1 wpis, 2–4 wpisy, 5+ wpisów.
 * Powyżej 20 decyduje cyfra jedności, stąd modulo (22 wpisy, ale 12 wpisów).
 */
export function postsPlural(count: number): string {
  if (count === 1) return 'wpis';
  const units = count % 10;
  const teens = count % 100;
  return units >= 2 && units <= 4 && !(teens >= 12 && teens <= 14) ? 'wpisy' : 'wpisów';
}

export const postUrl = (post: Post) => `/${post.data.category}/${post.id}/`;

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export const formatDate = (date: Date) => dateFormatter.format(date);

/** ISO 8601 (`2025-03-22`) do atrybutu `datetime` i danych strukturalnych. */
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Szacowany czas czytania. 200 słów na minutę to przyjęta średnia dla tekstu
 * czytanego po polsku ze zrozumieniem — wynik zaokrąglamy w górę do minuty.
 */
export function readingTime(body: string | undefined): number {
  const words = (body ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
