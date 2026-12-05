// Searches/Surveys "ask UMovingU to arrange this" requests (client
// decision, 2026-12-05 - replaces the original Stripe-charged ordering
// built from the Umovingu-Searches-Surveys-v2.html prototype). There's
// no live supplier integration and no way to track a third party's
// fulfilment status, so this never takes payment - it just captures
// property/contact details, emails ops to action manually, and confirms
// receipt to the customer by email.
export interface ServiceOrderCatalogueItem {
  id: string
  name: string
  description: string
  selfServeInfo: string
}

export interface CreateServiceOrderInput {
  passportId: string
  section: 'searches' | 'surveys'
  itemIds: string[]
  propertyAddress: string
  postcode: string
  purpose: string
  accessPreferences?: string
  specialIssueDescription?: string
  contactName: string
  contactEmail: string
  contactPhone?: string
  consent: boolean
}

export const useServiceOrders = () => {
  const config = useRuntimeConfig()
  const base = config.public.apiBase

  const headers = () => ({
    Authorization: `Bearer ${typeof window !== 'undefined' ? getToken() : ''}`,
    'Content-Type': 'application/json',
  })

  const getCatalogue = async (): Promise<{
    searches: ServiceOrderCatalogueItem[]
    surveys: ServiceOrderCatalogueItem[]
  }> => {
    return $fetch(`${base}/service-orders/catalogue`, { headers: headers() })
  }

  const createOrder = async (
    input: CreateServiceOrderInput,
  ): Promise<{
    orderId: string
    reference: string
    status: string
  }> => {
    return $fetch(`${base}/service-orders`, {
      method: 'POST',
      headers: headers(),
      body: input,
    })
  }

  const listMyOrders = async (): Promise<any[]> => {
    return $fetch(`${base}/service-orders/my`, { headers: headers() })
  }

  const getOrder = async (orderId: string): Promise<any> => {
    return $fetch(`${base}/service-orders/${orderId}`, { headers: headers() })
  }

  return { getCatalogue, createOrder, listMyOrders, getOrder }
}
