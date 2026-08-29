import { visit } from 'unist-util-visit';

/**
 * Identyfikatory nagłówków w wersji ASCII.
 *
 * Domyślny slugger Astro zostawia polskie znaki — nagłówek "Jak wygląda
 * Przegląd od AI?" dostaje id `jak-wygląda-przegląd-od-ai`. Wtyczka ez-toc
 * w starym WordPressie generowała warianty bez diakrytyków
 * (`jak-wyglada-przeglad-od-ai`); takie kotwice mogły trafić do linków
 * z zewnątrz i do zakładek, więc zachowujemy tamten format.
 *
 * Musi to być wtyczka remark, a nie rehype: `rehypeHeadingIds` Astro nadaje
 * identyfikator tylko wtedy, gdy nagłówek jeszcze go nie ma
 * (`typeof node.properties.id !== 'string'`). Ustawiając `hProperties.id`
 * na etapie remarka wyprzedzamy je, a zebrany spis treści od razu dostaje
 * właściwe wartości.
 */

const TRANSLITERATION = { ł: 'l', Ł: 'L', ß: 'ss', đ: 'd', Đ: 'D', ø: 'o', Ø: 'O' };

export function toAsciiSlug(value) {
  return value
    .replace(/[łŁßđĐøØ]/g, (char) => TRANSLITERATION[char])
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Tekst nagłówka sklejony z węzłów, które faktycznie coś wypisują. */
function headingText(node) {
  let text = '';
  visit(node, (child) => {
    if (child.type === 'text' || child.type === 'inlineCode') text += child.value;
  });
  return text;
}

export function remarkAsciiHeadingIds() {
  return (tree) => {
    const used = new Set();

    visit(tree, 'heading', (node) => {
      const slugBase = toAsciiSlug(headingText(node));
      if (!slugBase) return;

      // Transliteracja może skleić dwa nagłówki w jeden slug — numerujemy
      // duplikaty tak samo jak github-slugger, żeby id zostały unikalne.
      let slug = slugBase;
      for (let n = 1; used.has(slug); n += 1) slug = `${slugBase}-${n}`;
      used.add(slug);

      node.data ??= {};
      node.data.hProperties ??= {};
      node.data.hProperties.id = slug;
    });
  };
}
