import { useMutation } from '@tanstack/react-query'
import { createOrder } from '../../api/index.ts'
import type { CreateOrderRequest, Order } from '../../api/index.ts'

export function useCreateOrder() {
  return useMutation<Order, Error, CreateOrderRequest>({
    mutationFn: createOrder,
  })
}
