/**
 * The one spelling every comparison in this package uses: trimmed, lower
 * case, `-` between subtags. `pt_BR`, ` pt-BR ` and `PT-br` all become
 * `pt-br`, the spelling turystack gives a locale folder.
 *
 * Case carries no meaning in a language tag (RFC 5646 §2.1.1), so folding it
 * loses nothing. `_` is not valid BCP 47 but is what POSIX locales and some
 * stored preferences use, so it is accepted on the way in.
 */
export function normalizeLocale(tag: string): string {
  return tag.trim().replaceAll('_', '-').toLowerCase()
}

/** The primary language subtag: `pt` for `pt-br`, `zh` for `zh-hant-tw`. */
export function languageOf(tag: string): string {
  return normalizeLocale(tag).replace(/-.*$/s, '')
}
