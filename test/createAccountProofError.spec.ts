// @vitest-environment node
// (Node transform mode: the mocked ~/ aliases below are not resolvable
// outside Nuxt, and jsdom mode's import analysis rejects them before the
// mocks apply. sessionStorage is provided in memory further down.)
import { describe, it, expect, vi, beforeEach } from 'vitest'

// useCreateAccountData relies on Nuxt aliases (~/...) and auto-imported
// globals. Mock the aliased modules and stub the globals so the
// composable's own error handling can be exercised outside Nuxt.
// Fictional fixtures only.
const { registerMock } = vi.hoisted(() => ({ registerMock: vi.fn() }))

vi.mock('nuxt/app', () => ({ navigateTo: vi.fn() }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {}, params: {} }) }))
vi.mock('~/composables/useAuth', () => ({ useAuth: () => ({ register: registerMock }) }))
vi.mock('~/composables/useSession', () => ({
  useSession: () => ({
    email: { value: 'fictional.ada@example.test' },
    pendingSignup: { value: null },
  }),
}))
vi.mock('~/composables/useSessionFlag', () => ({ setSessionFlag: vi.fn() }))
vi.mock('~/utils/form-helpres', () => ({ toTitleCase: (s: string) => s }))
// The real helper, so storage and error classification are genuine.
vi.mock('~/utils/signupToken', () => vi.importActual('../utils/signupToken'))

import { useCreateAccountData } from '../composables/useCreateAccountData'
import {
  SIGNUP_TOKEN_STORAGE_KEY,
  SIGNUP_PROOF_EXPIRED_RESET_MESSAGE,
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

const alertMock = vi.fn()

beforeEach(() => {
  registerMock.mockReset()
  alertMock.mockReset()
  vi.stubGlobal('alert', alertMock)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBase: 'https://api.test.local' } }))
  vi.stubGlobal('setToken', vi.fn())
  vi.stubGlobal('setSessionFlag', vi.fn())
  vi.stubGlobal('usePushNotifications', () => ({ syncTokenAfterSignin: vi.fn() }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  sessionStorage.setItem(SIGNUP_TOKEN_STORAGE_KEY, 'fictional-signup-token')
})

// A fully valid form, so handleSubmit reaches register().
async function submitWithRegisterRejecting(err: unknown) {
  registerMock.mockRejectedValueOnce(err)
  const ca = useCreateAccountData()
  Object.assign(ca.form, {
    firstName: 'Ada',
    lastName: 'Fictional',
    mobile: '+447700900123',
    dateOfBirth: '1990-01-01',
    gender: 'other',
    password: 'fictional-pass-123',
    confirmPassword: 'fictional-pass-123',
  })
  ca.selectAddress({ id: 1, line1: '1 Example Street', line2: 'Testtown', postcode: 'ZZ1 1ZZ' })
  ca.acceptTerms()
  await ca.handleSubmit({ preventDefault() {}, stopPropagation() {} } as unknown as Event)
  return ca
}

describe('useCreateAccountData - register refuses the email proof', () => {
  it('sends the stored signupToken with register', async () => {
    await submitWithRegisterRejecting({ statusCode: 500 })
    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({ signupToken: 'fictional-signup-token' }),
    )
  })

  it.each([
    ['401 (missing/expired/used proof)', { statusCode: 401, data: { message: 'Please verify your email…' } }],
    ['400 naming signupToken', { statusCode: 400, data: { message: ['signupToken should not be empty'] } }],
  ])('on %s: shows the Forgot password message inline, clears the token, no alert', async (_l, err) => {
    const ca = await submitWithRegisterRejecting(err)

    expect(ca.proofExpiredMessage.value).toBe(SIGNUP_PROOF_EXPIRED_RESET_MESSAGE)
    expect(sessionStorage.getItem(SIGNUP_TOKEN_STORAGE_KEY)).toBeNull()
    expect(alertMock).not.toHaveBeenCalled()
  })

  it('on a 500: keeps the existing alert, sets no inline message, keeps the token', async () => {
    const ca = await submitWithRegisterRejecting({ statusCode: 500, data: { message: 'Server error' } })

    expect(ca.proofExpiredMessage.value).toBe('')
    expect(sessionStorage.getItem(SIGNUP_TOKEN_STORAGE_KEY)).toBe('fictional-signup-token')
    expect(alertMock).toHaveBeenCalledTimes(1)
    expect(alertMock).toHaveBeenCalledWith('Server error')
  })
})
