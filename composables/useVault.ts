// Vault rebuild (client mockup, 2 Oct 2026) - thin wrappers over the
// extended /documents endpoints (see umu-backend DocumentsController).
// Icons are the app's existing 3D illustration set (/public/op-icons/),
// reused from wherever a matching one already existed rather than adding
// new flat/emoji icons.
export const VAULT_CATEGORIES = [
  { key: 'property_information', label: 'Property information', icon: '/op-icons/investment/house.png' },
  { key: 'ownership_legal', label: 'Ownership & legal', icon: '/op-icons/yourDocuments/legal.jpeg' },
  { key: 'energy_utilities', label: 'Energy & utilities', icon: '/op-icons/yourDocuments/energy.jpeg' },
  { key: 'compliance', label: 'Compliance', icon: '/op-icons/calendar/shield.png' },
  { key: 'improvements_maintenance', label: 'Improvements & maintenance', icon: '/op-icons/misc/wrench.png' },
  { key: 'appliances_warranties', label: 'Appliances & warranties', icon: '/op-icons/investment/armchair.png' },
  { key: 'manuals', label: 'Manuals', icon: '/op-icons/misc/book.png' },
  { key: 'photos', label: 'Photos', icon: '/op-icons/misc/camera.png' },
]

// Visibility picker icons, shared by the document-detail page and the
// category list's visibility pills. ELIGIBLE added 2026-10-06: the backend's
// DocumentAccessLevel has always had 4 tiers, but this app's vault UI only
// ever offered 3 (no way to pick "include when I share" as its own tier,
// separate from "public"), so a document set to ELIGIBLE elsewhere (e.g. one
// of the other two frontends, which do offer it) rendered with no icon and
// its raw enum name as the label here.
export const VAULT_VISIBILITY_ICON: Record<string, string> = {
  PRIVATE: '/op-icons/investment/padlock.png',
  SELECTED: '/op-icons/profile/collaborators.jpeg',
  ELIGIBLE: '/op-icons/passportview/pendingCircle.svg',
  PUBLISHED: '/op-icons/misc/globe.png',
}

// Provenance/assurance status (client feedback, 2026-11-19) - mirrors
// computeProvenanceStatus in umu-backend/src/common/provenance-status.ts.
// Labels come straight from the backend response (provenanceStatusLabel);
// this map is just the per-status chip colour/icon for display.
export const VAULT_PROVENANCE_STYLE: Record<string, { icon: string; className: string }> = {
  added_by_homeowner: { icon: '/op-icons/misc/book.png', className: 'bg-gray-100 text-gray-600' },
  source_confirmed: { icon: '/op-icons/passportview/pendingCircle.svg', className: 'bg-blue-50 text-blue-700' },
  checked: { icon: '/op-icons/calendar/shield.png', className: 'bg-green-50 text-green-700' },
  needs_checking: { icon: '/op-icons/calendar/shield.png', className: 'bg-amber-50 text-amber-700' },
  expired: { icon: '/op-icons/misc/wrench.png', className: 'bg-red-50 text-red-700' },
}

export const useVault = () => {
  const config = useRuntimeConfig()
  const base = config.public.apiBase

  const getHeaders = () => {
    const token = getToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const getOverview = (passportId: string) =>
    $fetch(`${base}/documents/passport/${passportId}/vault-overview`, { headers: getHeaders() })

  // "Home records" (client mockup's term, also used by the other two
  // frontends): files attached as the answer to a passport question (e.g.
  // a certificate uploaded inside a task), as opposed to a document
  // deliberately filed via "+ Add document". Previously this app's vault
  // didn't surface these at all - see the addDocumentGrant comment below.
  // Reuses the existing /vault endpoint's homeRecords; no new backend
  // route needed.
  const getHomeRecords = async (passportId: string) => {
    const res: any = await $fetch(`${base}/documents/passport/${passportId}/vault`, { headers: getHeaders() })
    return res?.homeRecords ?? []
  }

  const getCategoryDocuments = (passportId: string, category: string, scope: 'property' | 'private') =>
    $fetch(`${base}/documents/passport/${passportId}/vault-category/${category}`, {
      headers: getHeaders(),
      query: { scope },
    })

  const getSharedWithMe = () =>
    $fetch(`${base}/documents/shared-with-me`, { headers: getHeaders() })

  const getDocumentDetail = (documentId: string) =>
    $fetch(`${base}/documents/${documentId}/detail`, { headers: getHeaders() })

  const updateDocumentMeta = (
    documentId: string,
    opts: { name?: string; category?: string | null; passportId?: string | null },
  ) =>
    $fetch(`${base}/documents/${documentId}/meta`, {
      method: 'POST',
      headers: getHeaders(),
      body: opts,
    })

  const setDocumentAccess = (documentId: string, accessLevel: 'PRIVATE' | 'SELECTED' | 'ELIGIBLE' | 'PUBLISHED') =>
    $fetch(`${base}/documents/user/${documentId}/access`, {
      method: 'POST',
      headers: getHeaders(),
      body: { accessLevel },
    })

  // Grants a specific collaborator access to a SELECTED-tier document.
  // Per-document sharing here only ever targets personal UserDocuments
  // added via "+ Add document" - Home records (getHomeRecords above) are
  // read-only in this app's vault, so the :kind segment is always 'user'.
  // Owner self-check ("I've reviewed this and it's correct and up to
  // date" - client feedback, 2026-11-19). Drives provenanceStatus shown on
  // the document detail page; see VAULT_PROVENANCE_STYLE above. kind
  // defaults to 'user' since this app's document detail page only shows
  // Vault documents (UserDocument) - home records (QuestionAnswer-based,
  // kind 'answer') are read-only here, see getHomeRecords above - but the
  // backend endpoint supports both, same :kind/:id split as setDocumentAccess.
  const setDocumentChecked = (documentId: string, checked: boolean, kind: 'answer' | 'user' = 'user') =>
    $fetch(`${base}/documents/${kind}/${documentId}/checked`, {
      method: 'POST',
      headers: getHeaders(),
      body: { checked },
    })

  const addDocumentGrant = (documentId: string, collaboratorUserId: string) =>
    $fetch(`${base}/documents/user/${documentId}/grants`, {
      method: 'POST',
      headers: getHeaders(),
      body: { collaboratorUserId },
    })

  const removeDocumentGrant = (documentId: string, collaboratorUserId: string) =>
    $fetch(`${base}/documents/user/${documentId}/grants/${collaboratorUserId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })

  const uploadDocument = (file: File, opts: { name?: string; category?: string; passportId?: string }) => {
    const form = new FormData()
    form.append('file', file)
    if (opts.name) form.append('name', opts.name)
    if (opts.category) form.append('category', opts.category)
    if (opts.passportId) form.append('passportId', opts.passportId)
    return $fetch(`${base}/documents`, { method: 'POST', headers: getHeaders(), body: form })
  }

  // Client report, 2026-12-01: the Vault's document-detail page had no way
  // to delete or replace a file at all, only metadata (visibility, sharing,
  // history). Both already existed on the backend (delete) or were added
  // alongside this fix (replace) - these were just never wired up here.
  const deleteDocument = (documentId: string) =>
    $fetch(`${base}/documents/${documentId}`, { method: 'DELETE', headers: getHeaders() })

  const replaceDocument = (documentId: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return $fetch(`${base}/documents/${documentId}/file`, { method: 'POST', headers: getHeaders(), body: form })
  }

  return {
    getOverview,
    getHomeRecords,
    getCategoryDocuments,
    getSharedWithMe,
    getDocumentDetail,
    updateDocumentMeta,
    setDocumentAccess,
    setDocumentChecked,
    addDocumentGrant,
    removeDocumentGrant,
    uploadDocument,
    deleteDocument,
    replaceDocument,
  }
}
