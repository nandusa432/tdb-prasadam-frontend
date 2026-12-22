import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  cancelOrder,
  configureMockApi,
  createOrder,
  formatLocalDate,
  getCounters,
  getItems,
  getOrders,
  getTemples,
  resetMockApiConfig,
  resetMockApiData,
} from './index.ts'

describe('mockApi', () => {
  beforeEach(() => {
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 0 })
    resetMockApiData(new Date(2026, 11, 22))
  })

  afterEach(() => {
    resetMockApiConfig()
    window.history.replaceState({}, '', '/')
    vi.restoreAllMocks()
  })

  it('seeds 2 temples, 9 items each (including Aravana ₹100, Appam ₹50, and inactive), 2 counters each, and 50 orders', async () => {
    const temples = await getTemples()
    expect(temples).toHaveLength(2)

    for (const temple of temples) {
      const items = await getItems(temple.id)
      expect(items).toHaveLength(9)

      const aravana = items.find((item) => item.name === 'Aravana')
      const appam = items.find((item) => item.name === 'Appam')
      const inactive = items.filter((item) => !item.isActive)

      expect(aravana?.price).toBe(100)
      expect(appam?.price).toBe(50)
      expect(inactive.length).toBeGreaterThanOrEqual(1)

      const counters = await getCounters(temple.id)
      expect(counters).toHaveLength(2)
    }

    const orders = await getOrders()
    expect(orders).toHaveLength(50)

    const statuses = new Set(orders.map((order) => order.status))
    expect(statuses).toEqual(new Set(['confirmed', 'collected', 'cancelled']))
  })

  it('produces deterministic seed data on reset', async () => {
    const firstOrders = await getOrders()
    resetMockApiData(new Date(2026, 11, 22))
    const secondOrders = await getOrders()

    expect(secondOrders).toEqual(firstOrders)
  })

  it('filters orders by templeId, status, collectionDate, and search', async () => {
    const allOrders = await getOrders()
    const sample = allOrders[0]

    const byTemple = await getOrders({ templeId: sample.templeId })
    expect(byTemple.every((o) => o.templeId === sample.templeId)).toBe(true)

    const byStatus = await getOrders({ status: 'confirmed' })
    expect(byStatus.length).toBeGreaterThan(0)
    expect(byStatus.every((o) => o.status === 'confirmed')).toBe(true)

    const byDate = await getOrders({ collectionDate: sample.collectionDate })
    expect(byDate.every((o) => o.collectionDate === sample.collectionDate)).toBe(true)

    const bySearch = await getOrders({ search: sample.tokenNumber.toLowerCase() })
    expect(bySearch.some((o) => o.id === sample.id)).toBe(true)
  })

  it('creates an order, calculates prices server-side, and is idempotent by requestId', async () => {
    const [temple] = await getTemples()
    const items = await getItems(temple.id)
    const [counter] = await getCounters(temple.id)

    const aravana = items.find((item) => item.name === 'Aravana')!
    const appam = items.find((item) => item.name === 'Appam')!
    const today = formatLocalDate(new Date())

    const request = {
      requestId: 'req-idempotent-1',
      templeId: temple.id,
      counterId: counter.id,
      devoteeName: 'Karthik Nair',
      devoteePhone: '9847012345',
      collectionDate: today,
      items: [
        { itemId: aravana.id, quantity: 2 },
        { itemId: appam.id, quantity: 3 },
      ],
    }

    const first = await createOrder(request)
    const second = await createOrder(request)

    expect(first.totalAmount).toBe(2 * 100 + 3 * 50)
    expect(first.items[0].lineTotal).toBe(200)
    expect(first.items[1].lineTotal).toBe(150)
    expect(first.status).toBe('confirmed')
    expect(second).toEqual(first)

    const allOrders = await getOrders()
    expect(allOrders).toHaveLength(51)
  })

  it('rejects inactive items, past dates, wrong-temple counters, and quantities above daily limit', async () => {
    const [temple1, temple2] = await getTemples()
    const items1 = await getItems(temple1.id)
    const counters1 = await getCounters(temple1.id)
    const counters2 = await getCounters(temple2.id)

    const activeItem = items1.find((item) => item.isActive)!
    const inactiveItem = items1.find((item) => !item.isActive)!
    const today = formatLocalDate(new Date())
    const yesterdayDate = new Date()
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const yesterday = formatLocalDate(yesterdayDate)

    await expect(
      createOrder({
        requestId: 'req-inactive',
        templeId: temple1.id,
        counterId: counters1[0].id,
        devoteeName: 'Devotee',
        devoteePhone: '9847000001',
        collectionDate: today,
        items: [{ itemId: inactiveItem.id, quantity: 1 }],
      }),
    ).rejects.toThrow(ApiError)

    await expect(
      createOrder({
        requestId: 'req-past-date',
        templeId: temple1.id,
        counterId: counters1[0].id,
        devoteeName: 'Devotee',
        devoteePhone: '9847000002',
        collectionDate: yesterday,
        items: [{ itemId: activeItem.id, quantity: 1 }],
      }),
    ).rejects.toThrow('past')

    await expect(
      createOrder({
        requestId: 'req-wrong-counter',
        templeId: temple1.id,
        counterId: counters2[0].id,
        devoteeName: 'Devotee',
        devoteePhone: '9847000003',
        collectionDate: today,
        items: [{ itemId: activeItem.id, quantity: 1 }],
      }),
    ).rejects.toThrow('counter')

    await expect(
      createOrder({
        requestId: 'req-over-limit',
        templeId: temple1.id,
        counterId: counters1[0].id,
        devoteeName: 'Devotee',
        devoteePhone: '9847000004',
        collectionDate: today,
        items: [{ itemId: activeItem.id, quantity: activeItem.dailyLimit + 1 }],
      }),
    ).rejects.toThrow('daily limit')
  })

  it('enforces dailyLimit across separate orders for the same date and frees quota on cancel', async () => {
    const [temple] = await getTemples()
    const items = await getItems(temple.id)
    const [counter] = await getCounters(temple.id)
    const item = items.find((it) => it.isActive)!

    const futureDate = new Date(2026, 11, 22)
    futureDate.setDate(futureDate.getDate() + 10)
    const targetDate = formatLocalDate(futureDate)

    const firstOrder = await createOrder({
      requestId: 'req-split-1',
      templeId: temple.id,
      counterId: counter.id,
      devoteeName: 'Devotee One',
      devoteePhone: '9847000010',
      collectionDate: targetDate,
      items: [{ itemId: item.id, quantity: item.dailyLimit }],
    })

    await expect(
      createOrder({
        requestId: 'req-split-2',
        templeId: temple.id,
        counterId: counter.id,
        devoteeName: 'Devotee Two',
        devoteePhone: '9847000011',
        collectionDate: targetDate,
        items: [{ itemId: item.id, quantity: 1 }],
      }),
    ).rejects.toThrow('daily limit')

    await cancelOrder(firstOrder.id)

    const retryOrder = await createOrder({
      requestId: 'req-split-3',
      templeId: temple.id,
      counterId: counter.id,
      devoteeName: 'Devotee Two',
      devoteePhone: '9847000011',
      collectionDate: targetDate,
      items: [{ itemId: item.id, quantity: 1 }],
    })
    expect(retryOrder.status).toBe('confirmed')
  })

  it('cancels a confirmed order and rejects cancelling collected or already cancelled orders', async () => {
    const confirmed = (await getOrders({ status: 'confirmed' }))[0]
    const cancelled = await cancelOrder(confirmed.id)
    expect(cancelled.status).toBe('cancelled')

    await expect(cancelOrder(confirmed.id)).rejects.toThrow('already cancelled')

    const collected = (await getOrders({ status: 'collected' }))[0]
    await expect(cancelOrder(collected.id)).rejects.toThrow('Collected orders')

    await expect(cancelOrder('non-existent-id')).rejects.toThrow(ApiError)
  })

  it('forces failures when ?failRate=1 is in the URL and supports configurable failure rate', async () => {
    window.history.replaceState({}, '', '/?failRate=1')
    await expect(getTemples()).rejects.toThrow(ApiError)

    window.history.replaceState({}, '', '/')
    configureMockApi({ minDelayMs: 0, maxDelayMs: 0, failRate: 1 })
    await expect(getTemples()).rejects.toThrow('Unable to reach')
  })
})
