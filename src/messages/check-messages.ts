import {
  type MessageFormatElement,
  parse,
  TYPE,
} from '@formatjs/icu-messageformat-parser'

/** What is wrong with one key of a locale, compared with the base. */
export type MessageProblemKind =
  /** The base has the key; the locale does not. */
  | 'missing'
  /** The locale has a key the base does not. */
  | 'extra'
  /** The message is not valid ICU, or not a string. */
  | 'invalid'
  /** The message takes other arguments than the base's. */
  | 'arguments'
  /** One side is a message, the other a group of keys. */
  | 'branch'
  /**
   * The key has a `.`, which use-intl rejects (`INVALID_KEY`): it reads a dot
   * as nesting. Reported in either locale, the base included.
   */
  | 'key'

/**
 * One problem `checkMessages` found. Never the message text: `expected` and
 * `actual` hold argument signatures (`'count:plural'`), the parser's error
 * kind (`'EXPECT_ARGUMENT_CLOSING_BRACE'`), `'message'`/`'branch'` or
 * use-intl's `'INVALID_KEY'`.
 */
export type MessageProblem = {
  /** The dotted path: `'iam.invite.subject'`. */
  key: string
  kind: MessageProblemKind
  /** What the base has, when it says something. */
  expected?: readonly string[]
  /** What the locale has, when it says something. */
  actual?: readonly string[]
}

/** A locale's messages: nested objects whose leaves are ICU strings. */
export type MessageTree = { readonly [key: string]: unknown }

const ARGUMENT_TYPES: Partial<Record<TYPE, string>> = {
  [TYPE.argument]: 'argument',
  [TYPE.date]: 'date',
  [TYPE.number]: 'number',
  [TYPE.plural]: 'plural',
  [TYPE.select]: 'select',
  [TYPE.tag]: 'tag',
  [TYPE.time]: 'time',
}

function isTree(value: unknown): value is MessageTree {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const isArray = Array.isArray(value)

  return !isArray
}

function isDotted(name: string): boolean {
  return name.includes('.')
}

/** `'a.b'` prints like `a` → `b`; `kind: 'key'` says it is one key. */
function dottedKey(key: string): MessageProblem {
  return { actual: ['INVALID_KEY'], key, kind: 'key' }
}

function join(prefix: string, key: string): string {
  return prefix === '' ? key : `${prefix}.${key}`
}

/** `name:type` of every argument and tag, nested ones included. */
function collect(elements: readonly MessageFormatElement[], into: Set<string>) {
  for (const element of elements) {
    const type = ARGUMENT_TYPES[element.type]

    if (type !== undefined && 'value' in element) {
      into.add(`${element.value}:${type}`)
    }
    if (element.type === TYPE.plural || element.type === TYPE.select) {
      for (const option of Object.values(element.options)) {
        collect(option.value, into)
      }
    }
    if (element.type === TYPE.tag) {
      collect(element.children, into)
    }
  }
}

type Parsed = { arguments: readonly string[] } | { error: string }

/** The sorted signature of `message`, or the parser's error kind. */
function signature(message: string): Parsed {
  let elements: MessageFormatElement[]

  try {
    elements = parse(message)
  } catch (error) {
    // The parser's message is its error kind; anything else is not echoed.
    const kind = error instanceof Error ? error.message : ''

    const isErrorKind = /^[A-Z_]+$/.test(kind)

    return { error: isErrorKind ? kind : 'INVALID_MESSAGE' }
  }

  const found = new Set<string>()

  collect(elements, found)

  return { arguments: [...found].sort() }
}

function sameList(left: readonly string[], right: readonly string[]) {
  if (left.length !== right.length) {
    return false
  }

  return left.every((value, index) => value === right[index])
}

function walk(
  base: MessageTree,
  target: MessageTree,
  prefix: string,
  problems: MessageProblem[],
) {
  for (const name of Object.keys(base).sort()) {
    const key = join(prefix, name)
    const expected = base[name]

    const dotted = isDotted(name)

    // Not walked into: use-intl cannot reach anything below it.
    if (dotted) {
      problems.push(dottedKey(key))
      continue
    }

    const present = Object.hasOwn(target, name)

    if (!present) {
      problems.push({ key, kind: 'missing' })
      continue
    }

    const actual = target[name]
    const expectedIsTree = isTree(expected)
    const actualIsTree = isTree(actual)

    if (expectedIsTree || actualIsTree) {
      if (expectedIsTree && actualIsTree) {
        walk(expected, actual, key, problems)
      } else {
        problems.push({
          actual: [actualIsTree ? 'branch' : 'message'],
          expected: [expectedIsTree ? 'branch' : 'message'],
          key,
          kind: 'branch',
        })
      }
      continue
    }

    if (typeof actual !== 'string') {
      problems.push({ actual: ['NOT_A_STRING'], key, kind: 'invalid' })
      continue
    }

    const parsedActual = signature(actual)

    if ('error' in parsedActual) {
      problems.push({ actual: [parsedActual.error], key, kind: 'invalid' })
      continue
    }

    // A base that is not a string or not valid ICU is reported when the base
    // is checked against itself; here there is nothing to compare with.
    const parsedExpected =
      typeof expected === 'string' ? signature(expected) : undefined

    if (parsedExpected === undefined || !('arguments' in parsedExpected)) {
      continue
    }

    const sameArguments = sameList(
      parsedExpected.arguments,
      parsedActual.arguments,
    )

    if (!sameArguments) {
      problems.push({
        actual: parsedActual.arguments,
        expected: parsedExpected.arguments,
        key,
        kind: 'arguments',
      })
    }
  }

  for (const name of Object.keys(target).sort()) {
    const inBase = Object.hasOwn(base, name)

    if (!inBase) {
      const key = join(prefix, name)
      const dotted = isDotted(name)

      problems.push(dotted ? dottedKey(key) : { key, kind: 'extra' })
    }
  }
}

/**
 * Compares a locale's messages with the base locale's, at runtime: the keys
 * (at any depth, none with a `.`), that every message is valid ICU, and
 * that it takes the same arguments — name and type (`argument`, `number`,
 * `date`, `time`, `plural`, `select`, `tag`), those inside a plural, a
 * select or a tag included. `satisfies LocaleMessages` catches the keys at build time; only
 * this catches `{org}` written for `{organization}` or a plural left open.
 *
 * Returns the problems, sorted by key; empty when the locale is sound. They
 * never carry the message text. Checking the base against itself reports
 * the base's own invalid messages and dotted keys.
 *
 * @example
 * ```ts
 * // src/i18n/messages.test.ts
 * it.each(locales)('%s matches the base', async (locale) => {
 *   expect(checkMessages(en, await loadMessages(locale))).toEqual([])
 * })
 * ```
 */
export function checkMessages(
  base: MessageTree,
  target: MessageTree,
): MessageProblem[] {
  const problems: MessageProblem[] = []

  walk(base, target, '', problems)

  return problems.sort((left, right) =>
    left.key < right.key ? -1 : left.key > right.key ? 1 : 0,
  )
}
