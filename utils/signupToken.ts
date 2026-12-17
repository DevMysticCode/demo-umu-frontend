// Proof of email ownership for the last sign-up step. POST /auth/verify-otp
// returns a single-use `signupToken` (valid 30 minutes) and POST
// /auth/register requires it for the same email. When register is called
// on a later page (create-account), the token is carried there in
// sessionStorage - tab-scoped and cleared on success.

export const SIGNUP_TOKEN_STORAGE_KEY = 'umu-signup-token'

// Shown on the verification page, where resending a code does recover.
export const SIGNUP_PROOF_EXPIRED_MESSAGE =
  'Your verification has expired — please verify your email again'

// Shown on create-account. By then the email is verified but the account
// has no password, so the sign-up pages refuse the email ("already
// exists") and only the existing Forgot password flow (on the sign-in
// page) recovers it.
export const SIGNUP_PROOF_EXPIRED_RESET_MESSAGE =
  'Your verification has expired. To finish setting up your account, use Forgot password with this email.'

const storage = (): Storage | null =>
  typeof sessionStorage !== 'undefined' ? sessionStorage : null

/** The signupToken from a verify-otp response, if the backend sent one. */
export function signupTokenFrom(verifyResponse: unknown): string | undefined {
  const token = (verifyResponse as { signupToken?: unknown } | null)?.signupToken
  return typeof token === 'string' && token ? token : undefined
}

export function storeSignupToken(token: string | undefined): void {
  const s = storage()
  if (!s) return
  if (token) s.setItem(SIGNUP_TOKEN_STORAGE_KEY, token)
  else s.removeItem(SIGNUP_TOKEN_STORAGE_KEY)
}

export function readSignupToken(): string | undefined {
  return storage()?.getItem(SIGNUP_TOKEN_STORAGE_KEY) || undefined
}

export function clearSignupToken(): void {
  storage()?.removeItem(SIGNUP_TOKEN_STORAGE_KEY)
}

/** `{ signupToken }` when there is one, otherwise `{}` - spread into the register body. */
export function withSignupToken(token: string | undefined): { signupToken?: string } {
  return token ? { signupToken: token } : {}
}

/**
 * True when a POST /auth/register failure means the email proof is missing,
 * expired, already used or for another email: register's only 401, or the
 * 400 the backend returns when the signupToken field is absent. Only call
 * this for register errors - verify-otp also uses 401 for a wrong code.
 */
export function isSignupProofError(err: unknown): boolean {
  const e = err as any
  const status = e?.statusCode ?? e?.status ?? e?.response?.status
  if (status === 401) return true
  if (status === 400) {
    const msg = e?.data?.message ?? e?.response?._data?.message
    const text = Array.isArray(msg) ? msg.join(' ') : String(msg ?? '')
    return /signupToken/i.test(text)
  }
  return false
}
