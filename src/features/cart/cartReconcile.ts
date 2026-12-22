import type { PrasadamItem } from '../../api/index.ts'
import type { CartItem } from './cartStorage.ts'

export interface ReconcileResult {
  items: CartItem[]
  changed: boolean
  notice: string | null
}

export function reconcileCartItems(
  cartItems: CartItem[],
  liveItems: PrasadamItem[],
): ReconcileResult {
  const liveById = new Map<string, PrasadamItem>()
  for (const item of liveItems) {
    liveById.set(item.id, item)
  }

  const nextItems: CartItem[] = []
  let removedCount = 0
  let priceChanged = false
  let quantityClamped = false
  let changed = false

  for (const entry of cartItems) {
    const live = liveById.get(entry.itemId)
    if (!live || !live.isActive) {
      removedCount += 1
      changed = true
      continue
    }

    const clampedQty = Math.max(1, Math.min(entry.quantity, live.dailyLimit))
    if (clampedQty !== entry.quantity) {
      quantityClamped = true
      changed = true
    }
    if (live.price !== entry.unitPrice) {
      priceChanged = true
      changed = true
    }
    if (live.name !== entry.name || live.dailyLimit !== entry.dailyLimit) {
      changed = true
    }

    nextItems.push({
      itemId: live.id,
      name: live.name,
      unitPrice: live.price,
      quantity: clampedQty,
      dailyLimit: live.dailyLimit,
    })
  }

  const notes: string[] = []
  if (removedCount > 0) {
    notes.push('Unavailable or inactive offerings were removed from your cart.')
  }
  if (priceChanged) {
    notes.push('Item prices were updated to current temple rates.')
  }
  if (quantityClamped) {
    notes.push('Item quantities were adjusted to match daily limits.')
  }

  return {
    items: nextItems,
    changed,
    notice: notes.length > 0 ? notes.join(' ') : null,
  }
}
