import { useQuery } from '@tanstack/react-query'
import { getOrders } from '../../api/index.ts'
import type { GetOrdersQuery } from '../../api/index.ts'

export function useOrders(query: GetOrdersQuery) {
  return useQuery({
    queryKey: ['orders', query],
    queryFn: () => getOrders(query),
  })
}
