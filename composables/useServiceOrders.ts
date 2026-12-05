// Searches/Surveys ordering (client prototype, 2026-12-05 -
// Umovingu-Searches-Surveys-v2.html). Unlike the prototype's mocked
// "Simulate Stripe payment" adapters, this calls the real backend
// (/service-orders) which takes a real Stripe payment - there's no live
// supplier integration yet, so fulfilment is manual (the backend emails
// ops on every paid/quote-requested order).
export interface ServiceOrderCatalogueItem {
  id: string
  name: string
  description: string
  pricePence: number | null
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
    totalAmountPence: number
    quoteOnly: boolean
    clientSecret: string | null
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
