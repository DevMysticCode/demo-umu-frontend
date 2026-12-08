import type { Image, SKRSContext2D } from '@napi-rs/canvas'

// Founding Homeowner certificate: the blank artwork (server/assets/certificate/
// template.png, 1373x959) with the owner's details drawn into the five spaces
// left for them - signature name, the "This certifies that..." sentence, founder
// number, property and date. Positions and sizes were measured from the client's
// completed sample.

export interface CertificateData {
  name: string
  founderNumber: number
  addressLine1: string
  addressLine2?: string
  // The day THIS property was claimed - each certificate carries its own, so a
  // user who claims again later gets that later date on the new certificate.
  claimedAt: Date | string
}

const NAVY = '#0A0F33'

const TEAL = '#0D9A99'

// The artwork is drawn at twice its own size so the text stays sharp when the
// certificate is zoomed or printed.
const SCALE = 2

// All coordinates are template pixels; `x` is the left edge of the visible ink.
const LAYOUT = {
  // Allura is lighter than the original signature face, so a hairline stroke in
  // the same colour brings it up to the same weight.
  name: { x: 106, baseline: 598, size: 140, min: 60, maxWidth: 960, stroke: 0.5 },
  sentence: { x: 105, baseline: 678, size: 21, min: 12, maxWidth: 1080 },
  number: { x: 104, baseline: 792, size: 61, min: 30, maxWidth: 280 },
  address: { x: 455, baseline: 769, size: 26, min: 14, maxWidth: 264, maxHeight: 104, leading: 1.25 },
  date: { x: 778, baseline: 770, size: 29, min: 20, maxWidth: 300 },
}

const FONTS: Array<[file: string, family: string]> = [
  ['Allura-400.ttf', 'Allura'],
  ['Montserrat-500.ttf', 'Montserrat Medium'],
  ['Montserrat-600.ttf', 'Montserrat SemiBold'],
  ['Montserrat-700.ttf', 'Montserrat Bold'],
]

// The canvas library is a native add-on. Load it on first use rather than at
// server start, so routes that never draw a certificate never load it - the
// dev server reloads its worker on every server-file change.
let canvasLib: Promise<typeof import('@napi-rs/canvas')> | null = null
const loadCanvasLib = () => (canvasLib ??= import('@napi-rs/canvas'))

let templateReady: Promise<Image> | null = null

// Fonts and artwork are loaded once per server instance.
function loadTemplate(): Promise<Image> {
  templateReady ??= (async () => {
    const { GlobalFonts, loadImage } = await loadCanvasLib()
    // server/assets is bundled by Nuxt as `assets:server`; subfolders become
    // ':'-separated key prefixes.
    const assets = useStorage('assets:server')
    for (const [file, family] of FONTS) {
      const data = await assets.getItemRaw(`certificate:${file}`)
      if (!data) throw new Error(`Certificate font missing: server/assets/certificate/${file}`)
      GlobalFonts.register(Buffer.from(data as Uint8Array), family)
    }
    const template = await assets.getItemRaw('certificate:template.png')
    if (!template) throw new Error('Certificate template missing: template.png')
    return loadImage(Buffer.from(template as Uint8Array))
  })().catch((err) => {
    templateReady = null
    throw err
  })
  return templateReady
}

export function formatFounderNumber(n: number): string {
  return `#${String(Math.max(0, Math.trunc(n))).padStart(6, '0')}`
}

// "24 September 2026", in UK time so a late-evening claim keeps its UK date.
export function formatCertificateDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value)
  const safe = Number.isNaN(date.getTime()) ? new Date() : date
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London',
  }).format(safe)
}

const clean = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()

interface Field {
  x: number
  baseline: number
  size: number
  min: number
  maxWidth: number
}

const inkWidth = (m: TextMetrics) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight

// Sets the largest font size (down to `min`) at which the text fits the field,
// and returns the x that puts the first letter's ink exactly on the field's left
// edge - script capitals in particular reach well outside their advance width.
function fitText(ctx: SKRSContext2D, text: string, family: string, field: Field): number {
  let size = field.size
  let m: TextMetrics
  do {
    ctx.font = `${size}px ${family}`
    m = ctx.measureText(text) as TextMetrics
  } while (inkWidth(m) > field.maxWidth && --size >= field.min)
  return field.x + m.actualBoundingBoxLeft
}

function wrapWords(ctx: SKRSContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxWidth) {
      lines[lines.length - 1] = `${last} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}

// The property column is narrow, so a long address wraps, and shrinks only when
// wrapping alone would run it too far down the page.
function drawAddress(ctx: SKRSContext2D, line1: string, line2: string) {
  const A = LAYOUT.address
  // A postcode never breaks across lines.
  const place = line2.replace(/ (\d[A-Z]{2})$/i, '\u00A0$1')
  const parts = [line1 && place ? `${line1},` : line1, place].filter(Boolean)
  let size = A.size
  let lines: string[]
  do {
    ctx.font = `${size}px "Montserrat SemiBold"`
    lines = parts.flatMap((part) => wrapWords(ctx, part, A.maxWidth))
  } while (
    (lines.length * size * A.leading > A.maxHeight ||
      lines.some((t) => ctx.measureText(t).width > A.maxWidth)) &&
    --size >= A.min
  )
  lines.forEach((t, i) => ctx.fillText(t, A.x, A.baseline + i * size * A.leading))
}

// Surname particles that stay lowercase unless they start the name.
const NAME_PARTICLES = new Set(['de', 'da', 'di', 'du', 'del', 'della', 'der', 'den', 'van', 'von', 'la', 'le', 'bin', 'binti'])

// Script capitals are ornate swashes, so capitals typed in a row ("VIVEK",
// "McDONALD") become an unreadable run of loops. Each part of a name - split on
// spaces, hyphens and apostrophes - is set in title case when it is shouted
// (two or more capitals in a row) or all lowercase. Anything else is the
// owner's own spelling and is kept: "McDonald", "DeShawn", initials "J.R.".
function formatNamePart(part: string): string {
  const letters = part.replace(/[^\p{L}]/gu, '')
  if (!letters) return part
  const shouted = /\p{Lu}{2,}/u.test(part)
  const lower = letters === letters.toLowerCase()
  if (!shouted && !lower) return part
  const titled = part.toLowerCase().replace(/\p{L}/u, (ch) => ch.toUpperCase())
  // Mc names keep their inner capital: "MCDONALD" -> "McDonald".
  return titled.replace(/^(\P{L}*Mc)(\p{Ll})/u, (_, prefix: string, ch: string) => prefix + ch.toUpperCase())
}

export function formatCertificateName(raw: string): string {
  return clean(raw)
    .split(' ')
    .map((word, i) => {
      if (i > 0 && NAME_PARTICLES.has(word.toLowerCase()) && !/\p{Lu}.*\p{Ll}/u.test(word)) {
        return word.toLowerCase()
      }
      return word
        .split(/([-'’])/)
        .map((piece, j) => (j % 2 ? piece : formatNamePart(piece)))
        .join('')
    })
    .join(' ')
}

export async function renderCertificate(
  data: CertificateData,
  format: 'jpeg' | 'png' = 'jpeg',
): Promise<Buffer> {
  const template = await loadTemplate()
  const { createCanvas } = await loadCanvasLib()
  const width = template.width * SCALE
  const height = template.height * SCALE
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(template, 0, 0, width, height)
  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = NAVY
  const L = LAYOUT

  // Signature name. Montserrat stands in for any letter Allura doesn't have.
  const name = formatCertificateName(data.name)
  const nameX = fitText(ctx, name, 'Allura, "Montserrat Medium"', L.name)
  const nameWidth = inkWidth(ctx.measureText(name) as TextMetrics)

  // The teal flourish under it, as long as the name. It is drawn on its own
  // layer so it can break where a letter's tail (g, y, j) passes through it.
  const layer = createCanvas(width, height)
  const under = layer.getContext('2d')
  under.scale(SCALE, SCALE)
  const x0 = L.name.x + nameWidth * 0.23
  const x1 = L.name.x + nameWidth * 0.985
  const at = (t: number) => x0 + (x1 - x0) * t
  under.fillStyle = TEAL
  under.beginPath()
  under.moveTo(x0, 647)
  under.bezierCurveTo(at(0.3), 616, at(0.7), 606, x1, 626)
  under.bezierCurveTo(at(0.7), 610.5, at(0.3), 620.5, x0, 647)
  under.fill()
  under.globalCompositeOperation = 'destination-out'
  under.font = ctx.font
  under.lineWidth = 16
  under.lineJoin = 'round'
  under.strokeText(name, nameX, L.name.baseline)
  ctx.drawImage(layer, 0, 0, template.width, template.height)

  ctx.strokeStyle = NAVY
  ctx.lineWidth = L.name.stroke
  ctx.lineJoin = 'round'
  ctx.fillText(name, nameX, L.name.baseline)
  ctx.strokeText(name, nameX, L.name.baseline)

  const draw = (text: string, family: string, field: Field) =>
    ctx.fillText(text, fitText(ctx, text, family, field), field.baseline)

  draw(
    `This certifies that ${name} is recognised as a Founding Homeowner in the UMU community.`,
    '"Montserrat Medium"',
    L.sentence,
  )
  draw(formatFounderNumber(data.founderNumber), '"Montserrat Bold"', L.number)
  drawAddress(ctx, clean(data.addressLine1), clean(data.addressLine2))
  draw(formatCertificateDate(data.claimedAt), '"Montserrat SemiBold"', L.date)

  return format === 'png' ? canvas.encode('png') : canvas.encode('jpeg', 90)
}
