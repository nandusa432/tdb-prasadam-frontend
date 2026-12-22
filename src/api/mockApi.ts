import { simulateNetwork } from './mockConfig.ts'
import { createSeedData, formatLocalDate } from './seed.ts'
import type { SeedData } from './seed.ts'
import { ApiError } from './types.ts'
import type {
  Counter,
  CreateOrderRequest,
  GetOrdersQuery,
  GetOrdersResult,
  Order,
  OrderItem,
  PrasadamItem,
  Temple,
} from './types.ts'

let store: SeedData = createSeedData()
let nextTokenNumber = 1051

export function resetMockApiData(referenceDate?: Date): void {
  store = createSeedData(referenceDate)
  nextTokenNumber = 1051
}

function cloneOrder(order: Order): Order {
  return {
    ...order,
    items: order.items.map((item) => ({ ...item })),
  }
}

function assertTempleExists(templeId: string): Temple {
  const temple = store.temples.find((t) => t.id === templeId)
  if (!temple) {
    throw new ApiError('NOT_FOUND', `Temple "${templeId}" was not found.`)
  }
  return temple
}

export async function getTemples(): Promise<Temple[]> {
  await simulateNetwork()
  return store.temples.map((t) => ({ ...t }))
}

export async function getItems(templeId: string): Promise<PrasadamItem[]> {
  await simulateNetwork()
  assertTempleExists(templeId)
  return store.items.filter((item) => item.templeId === templeId).map((item) => ({ ...item }))
}

export async function getCounters(templeId: string): Promise<Counter[]> {
  await simulateNetwork()
  assertTempleExists(templeId)
  return store.counters
    .filter((counter) => counter.templeId === templeId)
    .map((counter) => ({ ...counter }))
}

function normalizePhoneFilter(value: string): string {
  const withoutSpaces = value.replace(/\s+/g, '')
  if (withoutSpaces.startsWith('+91')) {
    return withoutSpaces.slice(3)
  }
  return withoutSpaces
}

export async function getOrders(
  query: GetOrdersQuery = {},
): Promise<GetOrdersResult> {
  await simulateNetwork()
  const searchTerm = query.search?.trim().toLowerCase()
  const phoneTerm = query.phone ? normalizePhoneFilter(query.phone) : ''

  const filtered = store.orders
    .filter((order) => {
      if (query.templeId && order.templeId !== query.templeId) {
        return false
      }
      if (query.status && order.status !== query.status) {
        return false
      }
      if (query.collectionDate && order.collectionDate !== query.collectionDate) {
        return false
      }
      if (phoneTerm && !order.devoteePhone.includes(phoneTerm)) {
        return false
      }
      if (searchTerm) {
        const matchesToken = order.tokenNumber.toLowerCase().includes(searchTerm)
        const matchesName = order.devoteeName.toLowerCase().includes(searchTerm)
        const matchesPhone = order.devoteePhone.toLowerCase().includes(searchTerm)
        if (!matchesToken && !matchesName && !matchesPhone) {
          return false
        }
      }
      return true
    })
    .sort((a, b) => {
      const dateCompare = b.collectionDate.localeCompare(a.collectionDate)
      if (dateCompare !== 0) {
        return dateCompare
      }
      return b.tokenNumber.localeCompare(a.tokenNumber)
    })

  const pageSize =
    query.pageSize && Number.isInteger(query.pageSize) && query.pageSize > 0
      ? query.pageSize
      : 10
  const page =
    query.page && Number.isInteger(query.page) && query.page > 0
      ? query.page
      : 1

  const total = filtered.length
  const start = (page - 1) * pageSize
  const orders = filtered.slice(start, start + pageSize).map(cloneOrder)

  return {
    orders,
    total,
    page,
    pageSize,
  }
}

function isValidLocalDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  )
}

function getBookedQuantityForDate(
  templeId: string,
  collectionDate: string,
  itemId: string,
): number {
  let total = 0
  for (const order of store.orders) {
    if (
      order.templeId !== templeId ||
      order.collectionDate !== collectionDate ||
      order.status === 'cancelled'
    ) {
      continue
    }
    for (const item of order.items) {
      if (item.itemId === itemId) {
        total += item.quantity
      }
    }
  }
  return total
}

export async function createOrder(request: CreateOrderRequest): Promise<Order> {
  await simulateNetwork()

  const requestId = request.requestId.trim()
  if (!requestId) {
    throw new ApiError('VALIDATION_ERROR', 'A valid requestId is required.')
  }

  const existingOrder = store.orders.find((o) => o.requestId === requestId)
  if (existingOrder) {
    return cloneOrder(existingOrder)
  }

  assertTempleExists(request.templeId)

  const counter = store.counters.find((c) => c.id === request.counterId)
  if (!counter) {
    throw new ApiError('NOT_FOUND', `Counter "${request.counterId}" was not found.`)
  }
  if (counter.templeId !== request.templeId) {
    throw new ApiError(
      'VALIDATION_ERROR',
      'Selected counter does not belong to the selected temple.',
    )
  }

  if (!isValidLocalDateString(request.collectionDate)) {
    throw new ApiError('VALIDATION_ERROR', 'Collection date must be a valid YYYY-MM-DD date.')
  }

  const todayLocal = formatLocalDate(new Date())
  if (request.collectionDate < todayLocal) {
    throw new ApiError('VALIDATION_ERROR', 'Collection date cannot be in the past.')
  }

  const devoteeName = request.devoteeName.trim()
  const devoteePhone = request.devoteePhone.trim()
  if (!devoteeName) {
    throw new ApiError('VALIDATION_ERROR', 'Devotee name is required.')
  }
  if (!devoteePhone) {
    throw new ApiError('VALIDATION_ERROR', 'Devotee phone is required.')
  }

  if (request.items.length === 0) {
    throw new ApiError('VALIDATION_ERROR', 'At least one prasadam item must be selected.')
  }

  const quantityByItem = new Map<string, number>()
  for (const entry of request.items) {
    if (!Number.isInteger(entry.quantity) || entry.quantity < 1) {
      throw new ApiError('VALIDATION_ERROR', 'Item quantity must be a positive whole number.')
    }
    quantityByItem.set(entry.itemId, (quantityByItem.get(entry.itemId) ?? 0) + entry.quantity)
  }

  const orderItems: OrderItem[] = []
  for (const [itemId, quantity] of quantityByItem.entries()) {
    const item = store.items.find((it) => it.id === itemId && it.templeId === request.templeId)
    if (!item) {
      throw new ApiError('VALIDATION_ERROR', `Item "${itemId}" is not available at this temple.`)
    }
    if (!item.isActive) {
      throw new ApiError('VALIDATION_ERROR', `Item "${item.name}" is currently inactive.`)
    }
    const alreadyBooked = getBookedQuantityForDate(
      request.templeId,
      request.collectionDate,
      item.id,
    )
    if (alreadyBooked + quantity > item.dailyLimit) {
      throw new ApiError(
        'VALIDATION_ERROR',
        `Quantity for "${item.name}" exceeds the daily limit of ${item.dailyLimit} (${alreadyBooked} already booked for ${request.collectionDate}).`,
      )
    }

    orderItems.push({
      itemId: item.id,
      name: item.name,
      unitPrice: item.price,
      quantity,
      lineTotal: item.price * quantity,
    })
  }

  const totalAmount = orderItems.reduce((sum, item) => sum + item.lineTotal, 0)
  const tokenNum = nextTokenNumber++

  const newOrder: Order = {
    id: `order-${tokenNum}`,
    tokenNumber: `TDB-${tokenNum}`,
    requestId,
    templeId: request.templeId,
    counterId: request.counterId,
    devoteeName,
    devoteePhone,
    collectionDate: request.collectionDate,
    items: orderItems,
    totalAmount,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  }

  store.orders.push(newOrder)
  return cloneOrder(newOrder)
}

export async function cancelOrder(orderId: string): Promise<Order> {
  await simulateNetwork()

  const order = store.orders.find((o) => o.id === orderId)
  if (!order) {
    throw new ApiError('NOT_FOUND', `Order "${orderId}" was not found.`)
  }

  if (order.status === 'collected') {
    throw new ApiError('VALIDATION_ERROR', 'Collected orders cannot be cancelled.')
  }
  if (order.status === 'cancelled') {
    throw new ApiError('VALIDATION_ERROR', 'Order is already cancelled.')
  }

  order.status = 'cancelled'
  return cloneOrder(order)
}
