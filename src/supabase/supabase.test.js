import { describe, it, expect } from 'vitest'
import { checkConfig, isSecretKey } from './config'
import { friendlyAuthError, friendlyDataError, OFFLINE_MESSAGE } from './errors'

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

  it('recognises being offline', () => {
    expect(friendlyAuthError({ name: 'AuthRetryableFetchError', status: 0 })).toBe(OFFLINE_MESSAGE)
    expect(friendlyAuthError(new TypeError('Failed to fetch'))).toBe(OFFLINE_MESSAGE)
  })

  it('has a safe fallback and nothing for no error', () => {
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
