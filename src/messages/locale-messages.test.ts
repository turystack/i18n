import { createTranslator } from 'use-intl/core'
import { describe, expect, expectTypeOf, it } from 'vitest'

import type { LocaleMessages } from './locale-messages.js'

const en = {
  iam: {
    invite: {
      pending:
        '{count, plural, one {# pending invite} other {# pending invites}}',
      subject: 'You were invited to {orgName}',
    },
  },
  product: 'Turystack',
} as const

describe('LocaleMessages', () => {
  it('keeps the shape and widens every leaf to string', () => {
    expectTypeOf<LocaleMessages<typeof en>>().toEqualTypeOf<{
      readonly iam: {
        readonly invite: {
          readonly pending: string
          readonly subject: string
        }
      }
      readonly product: string
    }>()
  })

  it('accepts a complete translation that says something else', () => {
    const ptBr = {
      iam: {
        invite: {
          pending:
            '{count, plural, one {# convite pendente} other {# convites pendentes}}',
          subject: 'Você foi convidado para {orgName}',
        },
      },
      product: 'Turystack',
    } satisfies LocaleMessages<typeof en>

    expect(ptBr.iam.invite.subject).toBe('Você foi convidado para {orgName}')
  })

  it('flags a missing key, at any depth', () => {
    const missingLeaf = {
      iam: {
        // @ts-expect-error `pending` is missing
        invite: {
          subject: 'Você foi convidado para {orgName}',
        },
      },
      product: 'Turystack',
    } satisfies LocaleMessages<typeof en>

    const missingBranch = {
      product: 'Turystack',
      // @ts-expect-error `iam` is missing
    } satisfies LocaleMessages<typeof en>

    expect([missingLeaf, missingBranch]).toHaveLength(2)
  })

  it('flags an extra key, at any depth', () => {
    const extraLeaf = {
      iam: {
        invite: {
          pending: '{count, plural, other {# convites}}',
          subject: 'Convite para {orgName}',
          // @ts-expect-error `title` is not in the base locale
          title: 'Convite',
        },
      },
      product: 'Turystack',
    } satisfies LocaleMessages<typeof en>

    const extraBranch = {
      // @ts-expect-error `billing` is not in the base locale
      billing: {
        due: 'Fatura',
      },
      iam: en.iam,
      product: 'Turystack',
    } satisfies LocaleMessages<typeof en>

    expect([extraLeaf, extraBranch]).toHaveLength(2)
  })

  it('flags a branch given as a leaf, and a leaf given as a branch', () => {
    const swapped = {
      // @ts-expect-error `iam` is a branch, not a string
      iam: 'Convites',
      // @ts-expect-error `product` is a string, not a branch
      product: {
        name: 'Turystack',
      },
    } satisfies LocaleMessages<typeof en>

    expect(swapped.iam).toBe('Convites')
  })

  it('types use-intl keys and params by the base locale', () => {
    const ptBr = {
      iam: {
        invite: {
          pending:
            '{count, plural, one {# convite pendente} other {# convites pendentes}}',
          subject: 'Você foi convidado para {orgName}',
        },
      },
      product: 'Turystack',
    } satisfies LocaleMessages<typeof en>
    const t = createTranslator({
      locale: 'pt-br',
      messages: ptBr as LocaleMessages<typeof en> as typeof en,
      onError: () => undefined,
      timeZone: 'UTC',
    })

    expect(t('iam.invite.pending', { count: 2 })).toBe('2 convites pendentes')
    expect(t('iam.invite.subject', { orgName: 'Acme' })).toBe(
      'Você foi convidado para Acme',
    )
    // @ts-expect-error not a key of the base locale
    t('iam.invite.title')
    // @ts-expect-error `orgName` is required
    t('iam.invite.subject')
  })
})
