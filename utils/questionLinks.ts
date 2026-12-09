// The backend's question data ships some "find out more" links with a
// placeholder address (https://www.google.com). These are the pages they are
// meant to open, matched on the link's label.
const LINKS_BY_LABEL: Record<string, string> = {
  'find out your council tax band': 'https://www.gov.uk/council-tax-bands',
  'find out more about service charges':
    'https://www.gov.uk/leasehold-property/service-charges-and-other-expenses',
}

const isRealUrl = (url: unknown) =>
  typeof url === 'string' &&
  /^https?:\/\//i.test(url) &&
  !/^https?:\/\/(www\.)?google\.com\/?$/i.test(url)

const fixLink = (item: any) => {
  const link = item?.externalLink
  if (!link || isRealUrl(link.url)) return item
  const url = LINKS_BY_LABEL[String(link.label ?? '').trim().toLowerCase()]
  return url ? { ...item, externalLink: { ...link, url } } : item
}

/** Replaces placeholder links on a question and on its parts. */
export const withRealLinks = (question: any) => {
  const fixed = fixLink(question)
  return Array.isArray(fixed?.parts)
    ? { ...fixed, parts: fixed.parts.map(fixLink) }
    : fixed
}
