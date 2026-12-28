import { describe, expect, it } from 'vitest'

import { checkMessages } from './check-messages.js'

const en = {
  iam: {
    invite: {
      pending:
        '{count, plural, one {# pending invite} other {# pending invites}}',
      subject: '{inviter} invited you to {organization}',
    },
    welcome: {
      since: 'Member since {joined, date, short}',
    },
  },
  product: 'Turystack',
} as const

const ptBr = {
  iam: {
    invite: {
      pending:
        '{count, plural, one {# convite pendente} other {# convites pendentes}}',
      subject: '{inviter} convidou você para {organization}',
    },
    welcome: {
      since: 'Membro desde {joined, date, short}',
    },
  },
  product: 'Turystack',
}

/** `ptBr` with `patch` merged at `iam.invite`. */
function invite(patch: Record<string, unknown>) {
  return {
    ...ptBr,
    iam: {
      ...ptBr.iam,
      invite: {
        ...ptBr.iam.invite,
        ...patch,
      },
    },
  }
}

describe('checkMessages', () => {
  it('finds nothing in a sound translation', () => {
    expect(checkMessages(en, ptBr)).toEqual([])
    expect(checkMessages(en, en)).toEqual([])
  })

  it('reports a missing key, at any depth', () => {
    const { pending: _, ...rest } = ptBr.iam.invite
    const { iam: __, ...noIam } = ptBr

    expect(
      checkMessages(en, {
        ...ptBr,
        iam: {
          ...ptBr.iam,
          invite: rest,
        },
      }),
    ).toEqual([{ key: 'iam.invite.pending', kind: 'missing' }])
    expect(checkMessages(en, noIam)).toEqual([{ key: 'iam', kind: 'missing' }])
  })

  it('reports an extra key, at any depth', () => {
    expect(
      checkMessages(en, {
        ...invite({ title: 'Convite' }),
        billing: { due: 'Fatura' },
      }),
    ).toEqual([
      { key: 'billing', kind: 'extra' },
      { key: 'iam.invite.title', kind: 'extra' },
    ])
  })

  it('reports a branch given as a message, and the other way round', () => {
    expect(
      checkMessages(en, {
        ...ptBr,
        iam: 'Convites',
        product: { name: 'Turystack' },
      }),
    ).toEqual([
      {
        actual: ['message'],
        expected: ['branch'],
        key: 'iam',
        kind: 'branch',
      },
      {
        actual: ['branch'],
        expected: ['message'],
        key: 'product',
        kind: 'branch',
      },
    ])
  })

  it('reports a plural left open as invalid, with the parser kind only', () => {
    const problems = checkMessages(
      en,
      invite({
        pending: '{count, plural, one {# convite} other {# convites}',
      }),
    )

    expect(problems).toEqual([
      {
        actual: ['EXPECT_ARGUMENT_CLOSING_BRACE'],
        key: 'iam.invite.pending',
        kind: 'invalid',
      },
    ])
    expect(JSON.stringify(problems)).not.toContain('convite')
  })

  it('reports a leaf that is not a string as invalid', () => {
    expect(checkMessages(en, { ...ptBr, product: 42 })).toEqual([
      { actual: ['NOT_A_STRING'], key: 'product', kind: 'invalid' },
    ])
  })

  it('reports {org} written for {organization}', () => {
    const problems = checkMessages(
      en,
      invite({ subject: '{inviter} convidou você para {org}' }),
    )

    expect(problems).toEqual([
      {
        actual: ['inviter:argument', 'org:argument'],
        expected: ['inviter:argument', 'organization:argument'],
        key: 'iam.invite.subject',
        kind: 'arguments',
      },
    ])
    expect(JSON.stringify(problems)).not.toContain('convidou')
  })

  it('compares the argument type, not only the name', () => {
    expect(
      checkMessages(en, {
        ...ptBr,
        iam: {
          ...ptBr.iam,
          welcome: { since: 'Membro desde {joined}' },
        },
      }),
    ).toEqual([
      {
        actual: ['joined:argument'],
        expected: ['joined:date'],
        key: 'iam.welcome.since',
        kind: 'arguments',
      },
    ])
  })

  it('reads arguments inside plural, select and tag', () => {
    const base = {
      a: '{n, plural, one {# by {author}} other {# by {author}}}',
      b: '{kind, select, user {{name}} other {<b>{who, number}</b>}}',
      c: '{at, time, short}',
    }

    expect(checkMessages(base, base)).toEqual([])
    expect(
      checkMessages(base, {
        a: '{n, plural, one {# de {autor}} other {# de {autor}}}',
        b: '{kind, select, user {{name}} other {<i>{who, number}</i>}}',
        c: '{at, date, short}',
      }),
    ).toEqual([
      {
        actual: ['autor:argument', 'n:plural'],
        expected: ['author:argument', 'n:plural'],
        key: 'a',
        kind: 'arguments',
      },
      {
        actual: ['i:tag', 'kind:select', 'name:argument', 'who:number'],
        expected: ['b:tag', 'kind:select', 'name:argument', 'who:number'],
        key: 'b',
        kind: 'arguments',
      },
      {
        actual: ['at:date'],
        expected: ['at:time'],
        key: 'c',
        kind: 'arguments',
      },
    ])
  })

  it("reports the base's own invalid messages when checked against itself", () => {
    const broken = { a: 'Hi {name', b: '{kind, select, x {X}}' }

    expect(checkMessages(broken, broken)).toEqual([
      {
        actual: ['EXPECT_ARGUMENT_CLOSING_BRACE'],
        key: 'a',
        kind: 'invalid',
      },
      { actual: ['MISSING_OTHER_CLAUSE'], key: 'b', kind: 'invalid' },
    ])
  })

  it('reports a key with a dot, which use-intl rejects, in either locale', () => {
    const nested = { a: { b: 'B' } }
    const dotted = { 'a.b': 'B' }
    const problem = { actual: ['INVALID_KEY'], key: 'a.b', kind: 'key' }

    // 'a.b' and a → b print the same path; only `kind: 'key'` tells them apart.
    expect(checkMessages(nested, dotted)).toEqual([
      { key: 'a', kind: 'missing' },
      problem,
    ])
    expect(checkMessages(dotted, nested)).toEqual([
      { key: 'a', kind: 'extra' },
      problem,
    ])
    expect(checkMessages(dotted, dotted)).toEqual([problem])
  })

  it('reports a dotted key at any depth, without walking into it', () => {
    expect(
      checkMessages(en, invite({ 'reminder.subject': { x: '{nope' } })),
    ).toEqual([
      {
        actual: ['INVALID_KEY'],
        key: 'iam.invite.reminder.subject',
        kind: 'key',
      },
    ])
  })
})
