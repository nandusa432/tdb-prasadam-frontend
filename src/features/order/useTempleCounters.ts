import { useQuery } from '@tanstack/react-query'
import { getCounters } from '../../api/index.ts'

export function useTempleCounters(templeId: string) {
  return useQuery({
    queryKey: ['counters', templeId],
    queryFn: () => getCounters(templeId),
    enabled: Boolean(templeId),
  })
}
