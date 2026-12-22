import { useQuery } from '@tanstack/react-query'
import { getItems } from '../../api/index.ts'

export function useTempleItems(templeId: string) {
  return useQuery({
    queryKey: ['items', templeId],
    queryFn: () => getItems(templeId),
    enabled: Boolean(templeId),
  })
}
