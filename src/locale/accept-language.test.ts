import { describe, expect, it } from 'vitest'

import { parseAcceptLanguage } from './accept-language.js'
import { resolveLocale } from './resolve-locale.js'

describe('parseAcceptLanguage', () => {
  it('reads a browser header best first', () => {
    expect(parseAcceptLanguage('pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7')).toEqual([
      'pt-BR',
      'pt',
      'en-US',
      'en',
    ])
  })

  it('sorts by weight, not by position', () => {
    expect(parseAcceptLanguage('en;q=0.5, pt-BR, es;q=0.8')).toEqual([
      'pt-BR',
      'es',
      'en',
    ])
  })

  it('keeps header order between equal weights', () => {
    expect(parseAcceptLanguage('es;q=0.8, en;q=0.8, pt;q=0.8')).toEqual([
      'es',
      'en',
      'pt',
    ])
  })

  it('drops a refusal, a wildcard and an empty entry', () => {
    expect(parseAcceptLanguage('en;q=0, *;q=0.5, , pt-BR')).toEqual(['pt-BR'])
  })

  it('drops an entry whose weight is not a weight', () => {
    expect(
      parseAcceptLanguage(
        'en;q=2, es;q=abc, fr;q=0.1234, pt;q=1.000, de;Q=0.3',
      ),
    ).toEqual(['pt', 'de'])
  })

  it('drops an entry whose weight is spaced or given twice', () => {
    expect(
      parseAcceptLanguage('en;q=abc;q=0.5, fr; q = 0.5, de;q=0.5;q=0.5, pt'),
    ).toEqual(['pt'])
  })

  it('ignores parameters other than q', () => {
    expect(parseAcceptLanguage('en;level=1;q=0.4, es')).toEqual(['es', 'en'])
  })

  it('reads a single stored tag as itself', () => {
    expect(parseAcceptLanguage('pt-BR')).toEqual(['pt-BR'])
  })

  it.each([undefined, null, '', ' , '])('reads %j as nothing', (header) => {
    expect(parseAcceptLanguage(header)).toEqual([])
  })

  it('feeds resolveLocale straight from a header', () => {
    expect(
      resolveLocale(
        parseAcceptLanguage('de-DE, en;q=0.5, pt-PT;q=0.9'),
        ['en', 'pt-br'],
        'en',
      ),
    ).toBe('pt-br')
  })
})
