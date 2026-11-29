import type { Order, ReviewAction } from '../types/order'

const AUTH_KEY = 'mrsqoop_admin_token'

class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T & { error?: string }
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Request failed.', response.status)
  }
  return data
}

function authHeaders(includeJson = true) {
  const headers: Record<string, string> = {}
  if (includeJson) headers['Content-Type'] = 'application/json'

  const token = sessionStorage.getItem(AUTH_KEY)
  if (token) headers.Authorization = `Bearer ${token}`

  return headers
}

export function getAuthToken() {
  return sessionStorage.getItem(AUTH_KEY)
}

export function setAuthToken(token: string) {
  sessionStorage.setItem(AUTH_KEY, token)
}

export function clearAuthToken() {
  sessionStorage.removeItem(AUTH_KEY)
}

export async function loginAdmin(username: string, password: string) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ username, password }),
  })

  const data = await parseJson<{ token: string }>(response)
  setAuthToken(data.token)
}

export async function requestPasswordReset() {
  const response = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: authHeaders(),
  })
  await parseJson<{ ok: boolean }>(response)
}

export async function resetPassword(token: string, username: string, password: string) {
  const response = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ token, username, password }),
  })
  await parseJson<{ ok: boolean }>(response)
}

export async function checkAdminSession() {
  const token = getAuthToken()
  if (!token) return false

  try {
    const response = await fetch('/api/auth/session', {
      headers: authHeaders(false),
    })
    const data = await parseJson<{ authenticated: boolean }>(response)
    if (!data.authenticated) clearAuthToken()
    return data.authenticated
  } catch {
    clearAuthToken()
    return false
  }
}

export async function fetchAllOrders(): Promise<Order[]> {
  const response = await fetch('/api/orders', {
    headers: authHeaders(false),
  })
  const data = await parseJson<{ orders: Order[] }>(response)
  return data.orders
}

export async function trackOrder(query: string): Promise<Order | null> {
  const response = await fetch(`/api/orders/track?q=${encodeURIComponent(query)}`)

  if (response.status === 404) return null

  const data = await parseJson<{ order: Order }>(response)
  return data.order
}

export async function createOrder(input: {
  customerName: string
  trackingId: string
  phone: string
  websiteShippedFrom: string
  billingUgx: number
  totalPackages?: number | null
}): Promise<{ order: Order } | { error: string }> {
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(input),
    })
    const data = await parseJson<{ order: Order }>(response)
    return { order: data.order }
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: error.message }
    }
    return { error: 'Could not create order.' }
  }
}

export async function advanceOrder(id: string): Promise<Order | null> {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({}),
  })
  const data = await parseJson<{ order: Order }>(response)
  return data.order
}

export async function updateOrderBilling(id: string, billingUgx: number): Promise<Order> {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ billingUgx }),
  })
  const data = await parseJson<{ order: Order }>(response)
  return data.order
}

/** Confirm, hold or cancel a paid order. Throws with the server's message on a conflict. */
export async function reviewOrder(id: string, review: ReviewAction, note?: string): Promise<Order> {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ review, note }),
  })
  const data = await parseJson<{ order: Order }>(response)
  return data.order
}

export async function deleteOrder(id: string) {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(false),
  })
  await parseJson<{ ok: boolean }>(response)
}

export async function getPushPublicKey(): Promise<string> {
  const response = await fetch('/api/push/subscribe')
  const data = await parseJson<{ publicKey: string }>(response)
  return data.publicKey
}

export async function savePushSubscription(
  orderId: string,
  subscription: PushSubscriptionJSON,
): Promise<void> {
  const response = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, subscription }),
  })
  await parseJson<{ ok: boolean }>(response)
}

export async function migrateDatabase() {
  const response = await fetch('/api/db/migrate', {
    method: 'POST',
    headers: authHeaders(false),
  })
  await parseJson<{ ok: boolean }>(response)
}

export { ApiError }

export interface PromoFlyer { id: string; url: string }

export interface ShopSettings {
  promoBanners?: PromoFlyer[]
  promoRotationSeconds?: number
  rate: number
  handlingPercent: number
  promo: { enabled: boolean; code: string; text: string; minOrder: number; discountUGX: number; endsAt: string }
  promoImageVersion: number
  /** Meta (Facebook/Instagram) ads tracking. */
  meta: { pixelId: string; testEventCode: string }
  /** Whether a Conversions API token is saved. The token itself is never sent back. */
  metaCapiTokenSet?: boolean
  /** Only when saving: a new token, or '' to remove it. Left out, the saved one stays. */
  metaCapiToken?: string
  /** Absa's card payment page (Pay by Link), used until the Secure Acceptance keys are set. */
  cardPayLink?: string
}

/** A card payment made through Absa's payment link, waiting for the operator to find it. */
export interface CardPayment {
  method?: 'airtel-merchant' | 'card-link'
  network?: string
  orderId: string
  customerName: string
  phone: string
  email: string | null
  amountUGX: number
  items: { name: string; qty: number }[]
  placedAt: string
  /** When the customer pressed "I've paid"; null if they haven't. */
  claimedAt: string | null
}

export async function fetchCardPayments(): Promise<CardPayment[]> {
  const response = await fetch('/api/settings?card=1', { headers: authHeaders(false) })
  return (await parseJson<{ payments: CardPayment[] }>(response)).payments
}

/** Record whether a payment of the exact amount was found in Absa's portal. */
export async function decideCardPayment(orderId: string, received: boolean): Promise<void> {
  const response = await fetch('/api/settings?card=1', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ orderId, received }),
  })
  await parseJson<{ ok: boolean }>(response)
}

export async function fetchShopSettings(): Promise<ShopSettings> {
  const response = await fetch('/api/settings', { headers: authHeaders(false) })
  return (await parseJson<{ settings: ShopSettings }>(response)).settings
}

export async function saveShopSettings(settings: ShopSettings): Promise<ShopSettings> {
  const response = await fetch('/api/settings', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(settings),
  })
  return (await parseJson<{ settings: ShopSettings }>(response)).settings
}

export async function uploadPromoBanner(dataUrl: string): Promise<PromoFlyer[]> {
  const response = await fetch('/api/settings-banner', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ dataUrl }),
  })
  return (await parseJson<{ banners: PromoFlyer[] }>(response)).banners
}

export async function removePromoBanner(id: string): Promise<PromoFlyer[]> {
  const response = await fetch('/api/settings-banner', { method: 'DELETE', headers: authHeaders(), body: JSON.stringify({ id }) })
  return (await parseJson<{ banners: PromoFlyer[] }>(response)).banners
}

export async function placeSupplierOrder(id: string): Promise<Order> {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ placeSupplier: true }),
  })
  const data = await parseJson<{ order: Order }>(response)
  return data.order
}

export interface SupplierQuote {
  lines: { name: string; qty: number; shipUSD: number; service: string }[]
  dubaiShipUSD: number
  dubaiShipUGX: number
  paidShipUGX: number
  paidHandlingUGX: number
  leftForUgandaLegUGX: number
}

/** The supplier's shipping cost to the Dubai warehouse for this order, without ordering anything. */
export async function quoteSupplierOrder(id: string): Promise<SupplierQuote> {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ placeSupplier: true, preview: true }),
  })
  return (await parseJson<{ quote: SupplierQuote }>(response)).quote
}

export async function updateOrderPackages(id: string, totalPackages: number): Promise<Order> {
  const response = await fetch(`/api/orders/item?id=${encodeURIComponent(id)}`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ totalPackages }) })
  return (await parseJson<{ order: Order }>(response)).order
}
