import { describe, expect, it } from 'vitest'

import { languageOf, normalizeLocale } from './normalize-locale.js'
import { matchLocale, resolveLocale } from './resolve-locale.js'

const SUPPORTED = ['en', 'pt-br', 'es'] as const

describe('normalizeLocale', () => {
  it.each([
    ['pt-BR', 'pt-br'],
    ['pt_BR', 'pt-br'],
    ['  PT-br ', 'pt-br'],
    ['zh_Hant_TW', 'zh-hant-tw'],
    ['', ''],
  ])('%j → %j', (input, expected) => {
    expect(normalizeLocale(input)).toBe(expected)
  })

  it('reads the language subtag', () => {
    expect(languageOf('pt-BR')).toBe('pt')
    expect(languageOf('EN')).toBe('en')
    expect(languageOf('zh_Hant_TW')).toBe('zh')
    expect(languageOf('')).toBe('')
  })
})

describe('matchLocale', () => {
  it.each([
    ['pt-BR', 'pt-br'],
    ['PT_br', 'pt-br'],
    ['en', 'en'],
    ['en-GB', 'en'],
    ['en-Latn-US', 'en'],
    ['es-MX', 'es'],
    ['pt', 'pt-br'],
    ['pt-PT', 'pt-br'],
  ])('%j → %j', (candidate, expected) => {
    expect(matchLocale(candidate, SUPPORTED)).toBe(expected)
  })

  it.each(['de', 'de-DE', '', '   ', '*'])(
    '%j matches nothing',
    (candidate) => {
      expect(matchLocale(candidate, SUPPORTED)).toBeUndefined()
    },
  )

  it('prefers the exact region over a sibling of the same language', () => {
    expect(matchLocale('pt-PT', ['pt-br', 'pt-pt'])).toBe('pt-pt')
    expect(matchLocale('pt-BR', ['pt-pt', 'pt-br'])).toBe('pt-br')
  })

  it('prefers the bare language over a sibling region', () => {
    expect(matchLocale('pt-AO', ['pt-br', 'pt'])).toBe('pt')
  })

  it('returns the supported spelling, not the candidate one', () => {
    expect(matchLocale('pt-br', ['en', 'pt-BR'])).toBe('pt-BR')
  })
})

describe('resolveLocale', () => {
  it('takes the first candidate that matches anything', () => {
    expect(resolveLocale(['de', 'es-AR', 'en'], SUPPORTED, 'en')).toBe('es')
  })

  it('ranks the same language above a lower-ranked one', () => {
    expect(resolveLocale(['pt-PT', 'en'], SUPPORTED, 'en')).toBe('pt-br')
  })

  it('accepts a single tag', () => {
    expect(resolveLocale('pt-BR', SUPPORTED, 'en')).toBe('pt-br')
  })

  it.each([
    [undefined],
    [null],
    [''],
    [[]],
    [[null, undefined, '']],
    [['de', 'fr-CA']],
  ])('falls back for %j', (candidates) => {
    expect(resolveLocale(candidates, SUPPORTED, 'pt-br')).toBe('pt-br')
  })

  it('falls back when nothing is supported', () => {
    expect(resolveLocale('en', [], 'en')).toBe('en')
  })
})
