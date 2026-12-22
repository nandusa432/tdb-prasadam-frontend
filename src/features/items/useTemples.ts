import { useQuery } from '@tanstack/react-query'
import { getTemples } from '../../api/index.ts'

export function useTemples() {
  return useQuery({
    queryKey: ['temples'],
    queryFn: getTemples,
  })
}
