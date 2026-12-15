export const usePassportApi = () => {
  const config = useRuntimeConfig()
  const base = config.public.apiBase

  const token = () => getToken()

  const headers = () => ({
    Authorization: `Bearer ${token()}`,
  })

  const getSections = (passportId: string) =>
    $fetch(`${base}/passport/${passportId}/sections`, {
      headers: headers(),
    })

  // Owner-only actions on the passport (add/remove collaborator, publish)
  // reject a collaborator who otherwise has legitimate view access to
  // /sections above - this tells the page which case it's looking at so it
  // can hide/disable those actions instead of letting them hit a
  // guaranteed rejection.
  const getAccess = (passportId: string) =>
    $fetch<{ isOwner: boolean; isCollaborator: boolean; permission: string | null }>(
      `${base}/passport/${passportId}/access`,
      { headers: headers() },
    )

  const getQuestions = (taskId: string) =>
    $fetch(`${base}/tasks/${taskId}/questions`, {
      headers: headers(),
    })

  const answerQuestion = (questionId: string, value: any) =>
    $fetch(`${base}/questions/${questionId}/answer`, {
      method: 'POST',
      headers: headers(),
      body: { value },
    })

  // Tenure correction (Ownership Profile's locked tenure CHIPS question) —
  // preview shows whether this change would add/remove the Leasehold
  // section before the seller confirms; confirm applies it. Both take the
  // same Title-Case value as the self-declare picker ('Freehold',
  // 'Share of Freehold', 'Leasehold', 'Commonhold', 'Shared Ownership',
  // 'Flying Freehold').
  const previewTenureCorrection = (questionId: string, value: string) =>
    $fetch<{ willAddSection: boolean; willRemoveSection: boolean }>(
      `${base}/questions/${questionId}/tenure-correction/preview`,
      {
        method: 'POST',
        headers: { ...headers(), 'Content-Type': 'application/json' },
        body: { value },
      },
    )

  const confirmTenureCorrection = (questionId: string, value: string) =>
    $fetch<{
      success: boolean
      sectionAdded: boolean
      sectionRemoved: boolean
      updatedSiblings: Array<{ id: string; skipped: boolean; status: string }>
    }>(`${base}/questions/${questionId}/tenure-correction/confirm`, {
      method: 'POST',
      headers: { ...headers(), 'Content-Type': 'application/json' },
      body: { value },
    })

  const completeTask = (taskId: string) =>
    $fetch(`${base}/tasks/${taskId}/complete`, {
      method: 'POST',
      headers: headers(),
    })

  const getPropertyImages = (passportId: string) =>
    $fetch<{ images: string[] }>(
      `${base}/passport/${passportId}/property-images`,
      {
        headers: headers(),
      },
    )

  const updatePropertyImages = (passportId: string, images: string[]) =>
    $fetch(`${base}/passport/${passportId}/property-images`, {
      method: 'PUT',
      headers: { ...headers(), 'Content-Type': 'application/json' },
      body: { images },
    })

  const uploadPropertyImage = (passportId: string, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return $fetch<{
      url: string
      name: string
      mimeType: string
      size: number
    }>(`${base}/passport/${passportId}/upload-image`, {
      method: 'POST',
      headers: headers(),
      body: formData,
    })
  }

  return {
    getSections,
    getAccess,
    getQuestions,
    answerQuestion,
    previewTenureCorrection,
    confirmTenureCorrection,
    completeTask,
    getPropertyImages,
    updatePropertyImages,
    uploadPropertyImage,
  }
}
