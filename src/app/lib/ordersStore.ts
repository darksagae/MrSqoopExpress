import { TRACKING_STAGES, type Order, type OrderItem, type TrackingStepView } from '../types/order'

const KAMPALA_TZ = 'Africa/Kampala'

export type OrderFilter = 'awaiting' | 'all' | 'inTransit' | 'atCustoms' | 'readyForPickup' | 'delivered'

const DELIVERED_STAGE = TRACKING_STAGES.length - 1

export function orderMatchesFilter(order: Order, filter: OrderFilter) {
  if (filter === 'all') return true
  // Paid and still needing the operator: not yet confirmed, or confirmed but not
  // yet placed with the supplier. A confirmed order stays here (with its
  // "Place order on AliExpress" button) until it is placed.
  if (filter === 'awaiting') {
    const status = order.review?.status
    if (status === 'pending' || status === 'on_hold') return true
    return status === 'confirmed' && order.supplier?.status !== 'placed'
  }
  if (filter === 'inTransit') {
    return order.currentStageIndex > 0 && order.currentStageIndex < 5
  }
  if (filter === 'atCustoms') {
    return order.currentStageIndex >= 5 && order.currentStageIndex <= 6
  }
  if (filter === 'readyForPickup') {
    return order.currentStageIndex === 8
  }
  return order.currentStageIndex >= DELIVERED_STAGE
}

export function filterOrdersByCategory(orders: Order[], filter: OrderFilter) {
  return orders.filter((order) => orderMatchesFilter(order, filter))
}

export function getOrderStats(orders: Order[]) {
  return {
    total: orders.length,
    awaiting: filterOrdersByCategory(orders, 'awaiting').length,
    inTransit: filterOrdersByCategory(orders, 'inTransit').length,
    atCustoms: filterOrdersByCategory(orders, 'atCustoms').length,
    readyForPickup: filterOrdersByCategory(orders, 'readyForPickup').length,
    delivered: filterOrdersByCategory(orders, 'delivered').length,
  }
}

function kampalaDateParts(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: KAMPALA_TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return {
    day: get('day'),
    month: get('month'),
    year: get('year'),
    hour: get('hour'),
    minute: get('minute'),
    dayPeriod: get('dayPeriod'),
  }
}

export function formatTimestamp(iso: string) {
  const parts = kampalaDateParts(iso)
  if (!parts) return iso

  return `${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} ${parts.dayPeriod}`
}

function formatTimestampTime(iso: string) {
  const parts = kampalaDateParts(iso)
  if (!parts) return ''

  return `${parts.hour}:${parts.minute} ${parts.dayPeriod}`
}

function formatRelativeDay(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null

  const today = new Date()
  const dayKey = (value: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: KAMPALA_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(value)

  const targetDay = dayKey(date)
  const currentDay = dayKey(today)

  if (targetDay === currentDay) return 'Today'

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (targetDay === dayKey(yesterday)) return 'Yesterday'

  return null
}

function getStageTimestamp(order: Order, stageIndex: number) {
  const entries = order.statusHistory.filter((entry) => entry.stageIndex === stageIndex)
  if (entries.length > 0) {
    return entries[entries.length - 1].timestamp
  }
  if (stageIndex === 0) return order.createdAt
  return null
}

export function formatUgx(amount: number) {
  return `UGX ${amount.toLocaleString('en-UG')}`
}

export function buildTimeline(order: Order): TrackingStepView[] {
  const lastStage = TRACKING_STAGES.length - 1

  return TRACKING_STAGES.map((label, index) => {
    let status: TrackingStepView['status'] = 'pending'

    if (order.currentStageIndex >= lastStage) {
      status = 'completed'
    } else if (index < order.currentStageIndex) {
      status = 'completed'
    } else if (index === order.currentStageIndex) {
      status = 'current'
    }

    const reachedAt = getStageTimestamp(order, index)
    let date = 'Pending'

    if (reachedAt) {
      const relativeDay = formatRelativeDay(reachedAt)
      date = relativeDay
        ? `${relativeDay}, ${formatTimestampTime(reachedAt)}`
        : formatTimestamp(reachedAt)
    } else if (index === lastStage && order.expectedDelivery && status === 'pending') {
      date = `Expected ${formatTimestamp(order.expectedDelivery)}`
    }

    return { label: index === 0 && order.source === 'shop' && order.paymentStatus !== 'SUCCESSFUL'
      ? (order.paymentStatus === 'FAILED' ? 'Payment not completed' : 'Awaiting payment confirmation') : label, date, status }
  }).slice(3)
}

export function formatOutstandingBilling(amount: number) {
  return amount > 0 ? formatUgx(amount) : 'To be confirmed'
}

export function buildOrderDetails(order: Order) {
  return [
    { label: 'Customer Name', value: order.customerName },
    { label: 'Website Shipped From', value: order.websiteShippedFrom },
    { label: 'Contact Detail', value: order.phone },
    { label: 'Total Packages', value: order.totalPackages == null ? 'To be confirmed' : String(order.totalPackages) },
    { label: order.source === 'shop' ? 'Order Total' : 'Outstanding Billing', value: order.source === 'shop' ? formatUgx(order.billingUgx) : formatOutstandingBilling(order.billingUgx) },
  ]
}

const PAYMENT_LABELS: Record<string, string> = {
  mtn: 'MTN Mobile Money',
  airtel: 'Airtel Money',
  card: 'Bank card',
}

export function paymentLabel(method: string | null | undefined) {
  return method ? PAYMENT_LABELS[method] ?? method : 'Paid online'
}

/** Goods, shipping and handling across all lines, as charged to the customer. */
export function orderBreakdown(items: OrderItem[]) {
  const sum = (pick: (i: OrderItem) => number) => items.reduce((n, i) => n + i.qty * pick(i), 0)
  const goods = sum((i) => i.unitUgx)
  const shipping = sum((i) => i.shipUgx)
  const handling = sum((i) => i.handlingUgx)
  return { goods, shipping, handling, total: goods + shipping + handling }
}

/** Supplier listing for a line, so the operator can open it and buy the right thing. */
export function supplierUrl(productId: string) {
  return /^\d+$/.test(productId) ? `https://www.aliexpress.com/item/${productId}.html` : null
}
