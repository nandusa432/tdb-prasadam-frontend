import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { PrasadamItem } from '../../api/index.ts'
import { useTempleItems } from '../items/useTempleItems.ts'
import { reconcileCartItems } from './cartReconcile.ts'
import {
  EMPTY_CART,
  loadCartFromStorage,
  saveCartToStorage,
} from './cartStorage.ts'
import type { CartItem, CartState } from './cartStorage.ts'

interface PendingTempleReplace {
  templeId: string
  item: PrasadamItem
}

interface CartContextValue {
  cart: CartState
  totalAmount: number
  totalCount: number
  isPlacingOrder: boolean
  setIsPlacingOrder: (placing: boolean) => void
  pendingReplace: PendingTempleReplace | null
  reconcileNotice: string | null
  dismissReconcileNotice: () => void
  addItem: (templeId: string, item: PrasadamItem) => void
  confirmReplaceTemple: () => void
  cancelReplaceTemple: () => void
  updateQuantity: (itemId: string, quantity: number) => void
  removeItem: (itemId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function toCartItem(item: PrasadamItem): CartItem {
  return {
    itemId: item.id,
    name: item.name,
    unitPrice: item.price,
    quantity: 1,
    dailyLimit: item.dailyLimit,
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(() => loadCartFromStorage())
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const [pendingReplace, setPendingReplace] =
    useState<PendingTempleReplace | null>(null)
  const [reconcileNotice, setReconcileNotice] = useState<string | null>(null)

  const cartItemsQuery = useTempleItems(cart.templeId)

  useEffect(() => {
    saveCartToStorage(cart)
  }, [cart])

  useEffect(() => {
    if (!cart.templeId || cart.items.length === 0 || !cartItemsQuery.data) {
      return
    }
    const result = reconcileCartItems(cart.items, cartItemsQuery.data)
    if (result.notice) {
      setReconcileNotice(result.notice)
    }
    if (result.changed) {
      if (result.items.length === 0) {
        setPendingReplace(null)
      }
      setCart((prev) =>
        result.items.length === 0
          ? EMPTY_CART
          : { templeId: prev.templeId, items: result.items },
      )
    }
  }, [cart.templeId, cart.items, cartItemsQuery.data])

  const value = useMemo<CartContextValue>(() => {
    const totalAmount = cart.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    )
    const totalCount = cart.items.reduce((sum, item) => sum + item.quantity, 0)

    return {
      cart,
      totalAmount,
      totalCount,
      isPlacingOrder,
      setIsPlacingOrder,
      pendingReplace,
      reconcileNotice,
      dismissReconcileNotice: () => {
        setReconcileNotice(null)
      },
      addItem: (templeId, item) => {
        if (isPlacingOrder) {
          return
        }
        if (
          cart.items.length > 0 &&
          cart.templeId &&
          cart.templeId !== templeId
        ) {
          setPendingReplace({ templeId, item })
          return
        }

        setReconcileNotice(null)
        setCart((prev) => {
          const existing = prev.items.find((entry) => entry.itemId === item.id)
          if (existing) {
            const nextQty = Math.min(existing.quantity + 1, item.dailyLimit)
            return {
              templeId,
              items: prev.items.map((entry) =>
                entry.itemId === item.id
                  ? { ...entry, quantity: nextQty }
                  : entry,
              ),
            }
          }
          return {
            templeId,
            items: [...prev.items, toCartItem(item)],
          }
        })
      },
      confirmReplaceTemple: () => {
        if (isPlacingOrder || !pendingReplace) {
          return
        }
        setReconcileNotice(null)
        setCart({
          templeId: pendingReplace.templeId,
          items: [toCartItem(pendingReplace.item)],
        })
        setPendingReplace(null)
      },
      cancelReplaceTemple: () => {
        if (isPlacingOrder) {
          return
        }
        setPendingReplace(null)
      },
      updateQuantity: (itemId, quantity) => {
        if (isPlacingOrder) {
          return
        }
        setCart((prev) => ({
          ...prev,
          items: prev.items.map((entry) => {
            if (entry.itemId !== itemId) {
              return entry
            }
            const clamped = Math.max(1, Math.min(quantity, entry.dailyLimit))
            return { ...entry, quantity: clamped }
          }),
        }))
      },
      removeItem: (itemId) => {
        if (isPlacingOrder) {
          return
        }
        const nextItems = cart.items.filter((entry) => entry.itemId !== itemId)
        if (nextItems.length === 0) {
          setPendingReplace(null)
        }
        setCart(
          nextItems.length === 0
            ? EMPTY_CART
            : { templeId: cart.templeId, items: nextItems },
        )
      },
      clearCart: () => {
        setIsPlacingOrder(false)
        setPendingReplace(null)
        setReconcileNotice(null)
        setCart(EMPTY_CART)
      },
    }
  }, [cart, isPlacingOrder, pendingReplace, reconcileNotice])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return ctx
}
