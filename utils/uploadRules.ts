/**
 * Shared rules for user file uploads (images + PDFs).
 *
 * One place for: what file types are accepted, the size cap, the
 * human-readable hint shown under each upload control, and the
 * pre-upload check that turns a bad pick into a clear message instead of
 * a failed request or a broken thumbnail. Start here when adding an
 * upload control to another section.
 */

export const UPLOAD_MAX_MB = 10
export const UPLOAD_MAX_BYTES = UPLOAD_MAX_MB * 1024 * 1024

/**
 * Listing explicit MIME types (not `image/*`) matters on iPhone/iPad:
 * Safari then converts HEIC camera photos to JPEG on pick, so the file
 * that reaches the backend is one every browser can display.
 */
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PDF_TYPE = 'application/pdf'
const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp']
const PDF_EXT = ['.pdf']

export const UPLOAD_ACCEPT_IMAGES_AND_PDF = [
  ...IMAGE_TYPES,
  PDF_TYPE,
  ...IMAGE_EXT,
  ...PDF_EXT,
].join(',')

export const UPLOAD_HINT_IMAGES_AND_PDF = `JPG, PNG, WEBP or PDF · up to ${UPLOAD_MAX_MB} MB each`

/**
 * Photos only - for buckets the backend limits to images (property-images
 * accepts JPEG/PNG/WEBP/HEIC only; a PDF there fails server-side).
 */
export const UPLOAD_ACCEPT_IMAGES = [...IMAGE_TYPES, ...IMAGE_EXT].join(',')

export const UPLOAD_HINT_IMAGES = `JPG, PNG or WEBP · up to ${UPLOAD_MAX_MB} MB each`

function extOf(name: string): string {
  const clean = name.split(/[?#]/)[0].toLowerCase()
  const dot = clean.lastIndexOf('.')
  return dot >= 0 ? clean.slice(dot) : ''
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Returns a user-facing reason the file can't be uploaded, or null if it's
 * fine. Checks type by MIME first, then extension (some browsers leave
 * `file.type` empty). Pass `allowPdf: false` for photo-only uploads.
 */
export function validateUploadFile(
  file: File,
  { allowPdf = true }: { allowPdf?: boolean } = {},
): string | null {
  const ext = extOf(file.name)
  const typeOk =
    IMAGE_TYPES.includes(file.type) ||
    (allowPdf && file.type === PDF_TYPE) ||
    (!file.type && (IMAGE_EXT.includes(ext) || (allowPdf && PDF_EXT.includes(ext))))
  if (!typeOk) {
    if (ext === '.heic' || ext === '.heif' || /hei[cf]/i.test(file.type)) {
      return `"${file.name}" is a HEIC photo. Please save it as JPG or PNG and try again.`
    }
    return allowPdf
      ? `"${file.name}" isn't a supported file. Please upload a JPG, PNG, WEBP or PDF.`
      : `"${file.name}" isn't a photo. Please upload a JPG, PNG or WEBP image.`
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    return `"${file.name}" is ${formatFileSize(file.size)}. The limit is ${UPLOAD_MAX_MB} MB per file.`
  }
  if (file.size === 0) {
    return `"${file.name}" is empty. Please choose a different file.`
  }
  return null
}

const EXT_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': PDF_TYPE,
}

/**
 * Some browsers leave `file.type` empty; the multipart part then goes out
 * as application/octet-stream and the backend's MIME allow-list rejects
 * it. Re-wrap such a file with the type its extension implies.
 */
export function withInferredType(file: File): File {
  if (file.type) return file
  const type = EXT_MIME[extOf(file.name)]
  return type ? new File([file], file.name, { type }) : file
}

/** True when a stored upload URL (or file name) points at a PDF. */
export function isPdfUpload(urlOrName: string | null | undefined): boolean {
  if (!urlOrName) return false
  return extOf(urlOrName) === '.pdf' || /application\/pdf/i.test(urlOrName)
}

/** Best-effort display name from an upload URL (last path segment). */
export function uploadFileName(url: string): string {
  try {
    const path = new URL(url, 'https://x.invalid').pathname
    const last = decodeURIComponent(path.split('/').pop() || '')
    return last || 'Document'
  } catch {
    return 'Document'
  }
}
