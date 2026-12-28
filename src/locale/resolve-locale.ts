import { languageOf, normalizeLocale } from './normalize-locale.js'

/**
 * What a reader asked for, best first: one tag, a list (`navigator.languages`,
 * `parseAcceptLanguage(header)`), or nothing at all.
 */
export type LocaleCandidates =
  | string
  | null
  | undefined
  | readonly (string | null | undefined)[]

/**
 * The supported locale one candidate maps to, or `undefined`.
 *
 * Three tries, most specific first:
 * 1. the same tag, ignoring case and `_` — `pt-BR` → `pt-br`;
 * 2. the tag with subtags dropped from the right — `en-GB` → `en`;
 * 3. another region of the same language — `pt` or `pt-PT` → `pt-br`.
 *
 * The third is why this package resolves on its own: a Portuguese reader is
 * better served by `pt-br` than by the English fallback.
 */
export function matchLocale<L extends string>(
  candidate: string,
  supported: readonly L[],
): L | undefined {
  const wanted = normalizeLocale(candidate)

  if (wanted === '' || wanted === '*') {
    return undefined
  }

  const normalized = supported.map(normalizeLocale)
  const subtags = wanted.split('-')

  for (let length = subtags.length; length > 0; length -= 1) {
    const index = normalized.indexOf(subtags.slice(0, length).join('-'))

    if (index >= 0) {
      return supported[index]
    }
  }

  const language = languageOf(wanted)
  const sibling = normalized.findIndex((tag) => languageOf(tag) === language)

  return sibling >= 0 ? supported[sibling] : undefined
}

/**
 * The supported locale that best serves a reader, or `fallback`.
 *
 * Candidates are tried in order, and the first one that matches anything
 * wins — so a reader asking `pt-PT, en` gets `pt-br` from a `['en', 'pt-br']`
 * app: the same language ranks above a lower-ranked one. The value returned
 * is spelled as `supported` spells it, so it can index the app's own maps.
 *
 * `fallback` is returned as given; checking it is one of `supported` belongs
 * to whoever configures the app, once, not to every call.
 */
export function resolveLocale<L extends string>(
  candidates: LocaleCandidates,
  supported: readonly L[],
  fallback: L,
): L {
  const list = typeof candidates === 'string' ? [candidates] : candidates

  for (const candidate of list ?? []) {
    if (!candidate) {
      continue
    }

    const match = matchLocale(candidate, supported)

    if (match !== undefined) {
      return match
    }
  }

  return fallback
}
