export interface CartItem {
  itemId: string
  name: string
  unitPrice: number
  quantity: number
  dailyLimit: number
}

export interface CartState {
  templeId: string
  items: CartItem[]
}

export const CART_STORAGE_KEY = 'tdb_prasadam_cart_v1'

export const EMPTY_CART: CartState = {
  templeId: '',
  items: [],
}

function isValidCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    typeof record.itemId === 'string' &&
    record.itemId.length > 0 &&
    typeof record.name === 'string' &&
    record.name.length > 0 &&
    typeof record.unitPrice === 'number' &&
    Number.isFinite(record.unitPrice) &&
    record.unitPrice >= 0 &&
    typeof record.quantity === 'number' &&
    Number.isInteger(record.quantity) &&
    record.quantity >= 1 &&
    typeof record.dailyLimit === 'number' &&
    Number.isInteger(record.dailyLimit) &&
    record.dailyLimit >= 1
  )
}

function isValidCartState(value: unknown): value is CartState {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const record = value as Record<string, unknown>
  if (typeof record.templeId !== 'string' || !Array.isArray(record.items)) {
    return false
  }
  if (record.items.length === 0) {
    return record.templeId === ''
  }
  return record.templeId.length > 0 && record.items.every(isValidCartItem)
}

export function loadCartFromStorage(): CartState {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) {
      return EMPTY_CART
    }
    const parsed: unknown = JSON.parse(raw)
    if (!isValidCartState(parsed)) {
      return EMPTY_CART
    }
    return parsed
  } catch {
    return EMPTY_CART
  }
}

export function saveCartToStorage(cart: CartState): void {
  try {
    if (cart.items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY)
      return
    }
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
  } catch {
    // Ignore storage quota or private-browsing errors so the UI remains usable.
  }
}
