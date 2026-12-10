import { describe, it, expect, vi } from 'vitest'
import { checkConfig, isSecretKey } from './config'
import { friendlyAuthError, friendlyDataError, OFFLINE_MESSAGE } from './errors'
import { assignmentToRow, stepToRow, rowsToAssignments } from './mapping'
import { diffAssignments } from '../rules'

// Builds a fake (unsigned, useless) JWT-shaped key with the given role.
const fakeJwt = (role) =>
  ['e30', btoa(JSON.stringify({ role })).replace(/=+$/, ''), 'sig'].join('.')

describe('checkConfig', () => {
  it('is off when either value is missing', () => {
    expect(checkConfig('', 'key').ok).toBe(false)
    expect(checkConfig('https://x.supabase.co', undefined)).toEqual({ ok: false, problem: 'missing' })
  })

  it('accepts a URL and a publishable key, trimming spaces and trailing slashes', () => {
    expect(checkConfig(' https://abc.supabase.co/ ', ' sb_publishable_123 ')).toEqual({
      ok: true,
      url: 'https://abc.supabase.co',
      key: 'sb_publishable_123',
    })
    expect(checkConfig('https://abc.supabase.co', fakeJwt('anon')).ok).toBe(true)
  })

  it('rejects a URL that is not a web address', () => {
    expect(checkConfig('abc.supabase.co', 'sb_publishable_1').problem).toBe('bad-url')
  })

  it('refuses secret keys that would bypass Row Level Security', () => {
    expect(checkConfig('https://abc.supabase.co', 'sb_secret_123').problem).toBe('secret-key')
    expect(checkConfig('https://abc.supabase.co', fakeJwt('service_role')).problem).toBe('secret-key')
  })
})

describe('isSecretKey', () => {
  it('spots both kinds of secret key and allows public ones', () => {
    expect(isSecretKey('sb_secret_abc')).toBe(true)
    expect(isSecretKey(fakeJwt('service_role'))).toBe(true)
    expect(isSecretKey(fakeJwt('anon'))).toBe(false)
    expect(isSecretKey('sb_publishable_abc')).toBe(false)
    expect(isSecretKey('not.a.jwt')).toBe(false)
  })
})

describe('friendlyAuthError', () => {
  it('explains common sign-in problems', () => {
    expect(friendlyAuthError({ code: 'invalid_credentials' })).toMatch(/don’t match/)
    expect(friendlyAuthError({ code: 'email_exists' })).toMatch(/already exists/)
    expect(friendlyAuthError({ code: 'user_already_exists' })).toMatch(/already exists/)
    expect(friendlyAuthError({ code: 'weak_password' })).toMatch(/too weak/)
    expect(friendlyAuthError({ code: 'email_not_confirmed' })).toMatch(/confirm your email/)
    expect(friendlyAuthError({ code: 'over_email_send_rate_limit' })).toMatch(/wait a few minutes/)
  })

  it('understands older servers that only send a message', () => {
    expect(friendlyAuthError({ message: 'Invalid login credentials' })).toMatch(/don’t match/)
    expect(friendlyAuthError({ message: 'User already registered' })).toMatch(/already exists/)
  })

  it('keeps only the start of a longer Supabase link', () => {
    expect(checkConfig('https://abc.supabase.co/rest/v1/', 'sb_publishable_1').url).toBe('https://abc.supabase.co')
    expect(checkConfig('https://abc.supabase.co/auth/v1', 'sb_publishable_1').url).toBe('https://abc.supabase.co')
  })

  it('explains setup problems instead of a vague message', () => {
    expect(friendlyAuthError({ status: 404, message: 'Invalid path specified in request URL' })).toMatch(/connection settings/)
    expect(friendlyAuthError({ code: 'email_address_not_authorized' })).toMatch(/team members/)
    expect(friendlyAuthError({ message: 'Email address not authorized' })).toMatch(/team members/)
    expect(friendlyAuthError({ status: 401, message: 'Invalid API key' })).toMatch(/connection settings/)
    expect(
      friendlyAuthError({ status: 500, code: 'unexpected_failure', message: 'Error sending confirmation email' })
    ).toMatch(/confirmation email failed/)
  })

  it('recognises being offline', () => {
    expect(friendlyAuthError({ name: 'AuthRetryableFetchError', status: 0 })).toBe(OFFLINE_MESSAGE)
    expect(friendlyAuthError(new TypeError('Failed to fetch'))).toBe(OFFLINE_MESSAGE)
  })

  it('has a safe fallback and nothing for no error', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(friendlyAuthError({ code: 'something_new' })).toBe('Something went wrong. Please try again.')
    expect(friendlyAuthError(null)).toBe('')
  })
})

describe('friendlyDataError', () => {
  it('explains offline, expired login and server problems', () => {
    expect(friendlyDataError(new TypeError('Failed to fetch'))).toBe(OFFLINE_MESSAGE)
    expect(friendlyDataError({ code: 'PGRST301', message: 'JWT expired' })).toMatch(/log in again/)
    expect(friendlyDataError({ code: '23514', message: 'check constraint' })).toMatch(/server had a problem/)
  })
})

describe('mapping between the app and the database', () => {
  const app = [
    {
      id: 'a1',
      name: 'Essay',
      description: 'MLA',
      deadline: '2027-01-10',
      subtasks: [
        { id: 's1', text: 'Research', done: true, doBy: '2027-01-02' },
        { id: 's2', text: 'Draft', done: false },
      ],
    },
    { id: 'a2', name: 'Lab', description: '', deadline: '2027-01-12', subtasks: [] },
  ]

  it('turns assignments and steps into rows and back without losing anything', () => {
    const diff = diffAssignments([], app)
    const assignmentRows = diff.upsertAssignments.map(assignmentToRow)
    const stepRows = diff.upsertSteps.map(stepToRow)
    expect(stepRows[0]).toEqual({
      id: 's1', assignment_id: 'a1', text: 'Research', done: true, do_by: '2027-01-02', position: 0,
    })
    expect(stepRows[1].do_by).toBeNull()
    expect(rowsToAssignments(assignmentRows, stepRows)).toEqual(app)
  })

  it('puts steps back in their saved order', () => {
    const rows = [
      { id: 's2', assignment_id: 'a1', text: 'Second', done: false, do_by: null, position: 1 },
      { id: 's1', assignment_id: 'a1', text: 'First', done: false, do_by: null, position: 0 },
    ]
    const [a] = rowsToAssignments([{ id: 'a1', name: 'X', description: null, deadline: '2027-01-01' }], rows)
    expect(a.subtasks.map((s) => s.text)).toEqual(['First', 'Second'])
    expect(a.description).toBe('')
  })
})
