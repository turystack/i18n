<div align="center">
  <a href="https://tury.dev"><img src="https://tury.dev/logo.svg" alt="Turystack" width="88" height="88" /></a>
  <h1>@turystack/i18n</h1>
  <p>Locale resolution and message checks for apps that translate with use-intl.</p>
  <p>
    <a href="https://www.npmjs.com/package/@turystack/i18n"><img src="https://img.shields.io/npm/v/@turystack/i18n" alt="npm version" /></a>
    <a href="https://github.com/turystack/i18n/actions/workflows/typecheck.yml"><img src="https://github.com/turystack/i18n/actions/workflows/typecheck.yml/badge.svg?branch=main" alt="Typecheck and Lint" /></a>
    <a href="https://github.com/turystack/i18n/actions/workflows/tests.yml"><img src="https://github.com/turystack/i18n/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests" /></a>
    <a href="https://github.com/turystack/i18n/actions/workflows/build.yml"><img src="https://github.com/turystack/i18n/actions/workflows/build.yml/badge.svg?branch=main" alt="Build" /></a>
    <a href="https://github.com/turystack/i18n/actions/workflows/tests.yml"><img src="https://img.shields.io/badge/coverage-%E2%89%A585%25%20per%20file-brightgreen" alt="Coverage of at least 85% in every file" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript" /></a>
    <a href="https://github.com/turystack/i18n/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  </p>
  <p>
    <a href="https://tury.dev/libs/i18n">Documentation</a> ·
    <a href="https://www.npmjs.com/package/@turystack/i18n">npm</a> ·
    <a href="https://github.com/turystack/i18n/issues">Issues</a>
  </p>
</div>

## What it solves

Turystack's thin layer for use-intl: locale resolution, Accept-Language
parsing, `LocaleMessages`, the type that keeps every locale complete, and
`checkMessages`, which checks what the type cannot see. No React, no Nest,
no DOM — the same rules run in the browser and on the server. One runtime
dependency: `@formatjs/icu-messageformat-parser`, for `checkMessages`.

- **The closest locale:** `resolveLocale` finds the one to serve from what the browser asks for.
- **Complete translations:** `LocaleMessages` fails the build on a missing or an extra key.
- **What a type cannot see:** `checkMessages` reports invalid ICU and arguments that differ.
- **No React, no Nest, no DOM:** the same rules in the browser and on the server.

## Installation

```bash
pnpm add @turystack/i18n
```

The app translates with `use-intl` (`use-intl/core` on the server); this
package never imports it.

## Usage

```ts
import { type LocaleMessages, resolveLocale } from '@turystack/i18n'

// src/i18n/pt-br/iam/index.ts — a missing or extra key fails tsc
export default {
  invite: { subject: 'Você foi convidado para {orgName}' },
} satisfies LocaleMessages<typeof en>

resolveLocale(navigator.languages, ['en', 'pt-br'], 'en') // 'pt-br' for pt-PT
```

### checkMessages

`satisfies LocaleMessages` checks keys at build time. `checkMessages(base,
locale)` checks the rest at run time: keys at any depth, ICU that does not
parse, and each message's arguments — name and type, those inside a plural,
a select or a tag included. It returns the problems, never the text:

```ts
// src/i18n/messages.test.ts
import { checkMessages } from '@turystack/i18n'

it.each(locales)('%s matches the base', async (locale) => {
  expect(checkMessages(en, await loadMessages(locale))).toEqual([])
})

checkMessages(en, { invite: { subject: 'Convite para {org}' } })
// [{ key: 'invite.subject', kind: 'arguments',
//    expected: ['orgName:argument'], actual: ['org:argument'] }]
```

`kind` is `missing`, `extra`, `branch` (a message where a group is, or the
reverse), `invalid` (`actual` holds the parser's error kind), `arguments` or
`key` (a key with a `.`, which use-intl rejects as `INVALID_KEY`). The base
checked against itself reports its own invalid messages and dotted keys.

## Documentation

**https://tury.dev/libs/i18n**

## Development

```bash
pnpm install
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

## License

[MIT](https://github.com/turystack/i18n/blob/main/LICENSE) © Turystack
