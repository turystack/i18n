/**
 * The shape another locale's messages must have, given the base locale's.
 *
 * Same keys, nested the same way, every leaf a `string` — wide, so a
 * translation is free to say something else than the base. Meant for
 * `satisfies`, which then flags a missing key and an extra one:
 *
 * @example
 * ```ts
 * // src/i18n/en/iam/index.ts
 * export default { invite: { subject: 'You were invited to {orgName}' } } as const
 *
 * // src/i18n/pt-br/iam/index.ts
 * import type en from '../../en/iam/index.js'
 *
 * export default {
 *   invite: { subject: 'Você foi convidado para {orgName}' },
 * } satisfies LocaleMessages<typeof en>
 * ```
 *
 * Only a type: nothing of it exists at runtime.
 */
export type LocaleMessages<T> = {
  readonly [K in keyof T]: LocaleMessage<T[K]>
}

/** One entry: a leaf becomes `string`, a branch recurses. */
type LocaleMessage<V> = V extends string ? string : LocaleMessages<V>
