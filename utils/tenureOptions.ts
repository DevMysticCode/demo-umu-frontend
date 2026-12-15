// The 6 Title-Case tenure labels used across self-declare (claim screen),
// the Ownership Profile CHIPS question's "What is the type of the
// ownership?" options, and the tenure-correction preview/confirm endpoints.
// Keep this in sync with the backend's ALLOWED_TENURES (property.service.ts)
// and PassportService.TENURE_TO_CHIPS_VALUE (passport.service.ts).
export const TENURE_OPTIONS = [
  'Freehold',
  'Share of Freehold',
  'Leasehold',
  'Commonhold',
  'Shared Ownership',
  'Flying Freehold',
] as const

export type TenureOption = (typeof TENURE_OPTIONS)[number]
