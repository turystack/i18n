const QUALITY = /^q=(0(\.\d{0,3})?|1(\.0{0,3})?)$/i

/**
 * The tags of an `Accept-Language` header, best first (RFC 9110 §12.5.4).
 *
 * Sorted by `q`, ties kept in header order. A `q=0` entry is a refusal and is
 * dropped, as is `*` (it names no language) and an entry whose `q` is not a
 * valid weight. A single tag with no `q` comes back as itself, so a stored
 * preference such as `pt-BR` can go through the same call as a header.
 *
 * Weights count: `en;q=0.8, pt` reads as `pt` first.
 */
export function parseAcceptLanguage(
  header: string | null | undefined,
): string[] {
  if (!header) {
    return []
  }

  const entries: { order: number; quality: number; tag: string }[] = []

  for (const [order, part] of header.split(',').entries()) {
    const [rawTag = '', ...params] = part.split(';')
    const tag = rawTag.trim()

    if (tag === '' || tag === '*') {
      continue
    }

    // A weight that is malformed, spaced (`q = 0.5`) or given twice makes the
    // entry unreadable, and an unreadable entry is dropped, never ranked first.
    const weights = params
      .map((value) => value.trim())
      .filter((param) => /^q\s*=/i.test(param))
    let valid = weights.length === 0

    if (weights.length === 1) {
      valid = QUALITY.test(weights[0] ?? '')
    }

    const quality = weights.length === 1 ? Number(weights[0]?.slice(2)) : 1

    if (valid && quality > 0) {
      entries.push({ order, quality, tag })
    }
  }

  return entries
    .sort(
      (left, right) => right.quality - left.quality || left.order - right.order,
    )
    .map((entry) => entry.tag)
}
