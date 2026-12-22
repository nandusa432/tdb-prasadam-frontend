import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cancelOrder } from '../../api/index.ts'
import type { GetOrdersResult, Order } from '../../api/index.ts'

export function useCancelOrder() {
  const queryClient = useQueryClient()

  return useMutation<Order, Error, string>({
    mutationFn: cancelOrder,
    onSuccess: (cancelledOrder) => {
      queryClient.setQueriesData<GetOrdersResult>(
        { queryKey: ['orders'] },
        (existing) => {
          if (!existing) {
            return existing
          }
          return {
            ...existing,
            orders: existing.orders.map((order) =>
              order.id === cancelledOrder.id ? cancelledOrder : order,
            ),
          }
        },
      )
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}
