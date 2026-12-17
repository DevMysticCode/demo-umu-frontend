import { describe, it, expect, beforeEach } from 'vitest'
import {
  SIGNUP_TOKEN_STORAGE_KEY,
  SIGNUP_PROOF_EXPIRED_MESSAGE,
  SIGNUP_PROOF_EXPIRED_RESET_MESSAGE,
  signupTokenFrom,
  storeSignupToken,
  readSignupToken,
  clearSignupToken,
  withSignupToken,
  isSignupProofError,
} from '../utils/signupToken'

// In-memory stand-in when the test environment has no sessionStorage.
if (typeof (globalThis as any).sessionStorage === 'undefined') {
  const mem = new Map<string, string>()
  ;(globalThis as any).sessionStorage = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  }
}

describe('signupToken helpers (verify-otp -> register proof)', () => {
  beforeEach(() => sessionStorage.removeItem(SIGNUP_TOKEN_STORAGE_KEY))

  it('reads the signupToken from a verify-otp response, and nothing from an older response', () => {
    expect(signupTokenFrom({ token: 'a', signupToken: 'fictional-signup-token' })).toBe('fictional-signup-token')
    expect(signupTokenFrom({ token: 'a' })).toBeUndefined()
    expect(signupTokenFrom(null)).toBeUndefined()
    expect(signupTokenFrom({ signupToken: 42 })).toBeUndefined()
  })

  it('carries the token through sessionStorage and clears it', () => {
    storeSignupToken('fictional-signup-token')
    expect(readSignupToken()).toBe('fictional-signup-token')
    clearSignupToken()
    expect(readSignupToken()).toBeUndefined()
  })

  it('storing "no token" removes a stale one rather than keeping it', () => {
    storeSignupToken('stale')
    storeSignupToken(undefined)
    expect(readSignupToken()).toBeUndefined()
  })

  it('adds signupToken to the register body only when there is one', () => {
    expect(withSignupToken('t')).toEqual({ signupToken: 't' })
    expect(withSignupToken(undefined)).toEqual({})
  })

  it('recognises register proof failures (401, or 400 naming signupToken)', () => {
    expect(isSignupProofError({ statusCode: 401, data: { message: 'Please verify…' } })).toBe(true)
    expect(isSignupProofError({ response: { status: 401 } })).toBe(true)
    expect(
      isSignupProofError({ statusCode: 400, data: { message: ['signupToken should not be empty', 'signupToken must be a string'] } }),
    ).toBe(true)
  })

  it('does not treat other register failures as proof failures', () => {
    expect(isSignupProofError({ statusCode: 400, data: { message: ['phone must be in E.164 format'] } })).toBe(false)
    expect(isSignupProofError({ statusCode: 429 })).toBe(false)
    expect(isSignupProofError(new Error('network down'))).toBe(false)
  })

  it('uses the agreed customer-facing message', () => {
    expect(SIGNUP_PROOF_EXPIRED_MESSAGE).toBe('Your verification has expired — please verify your email again')
  })

  it('sends create-account users to Forgot password, since sign-up now refuses their verified email', () => {
    expect(SIGNUP_PROOF_EXPIRED_RESET_MESSAGE).toBe(
      'Your verification has expired. To finish setting up your account, use Forgot password with this email.',
    )
    expect(SIGNUP_PROOF_EXPIRED_RESET_MESSAGE).not.toMatch(/verify your email again/)
  })
})
