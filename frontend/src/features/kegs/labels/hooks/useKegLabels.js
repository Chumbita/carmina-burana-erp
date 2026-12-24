import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'

import { kegService } from '@/lib/api/kegService'
import { queryKeys } from '@/lib/query-keys'
import { toLotOptions } from '../dto/kegLabel.dto'

const EMPTY = []

/** Labels to print: one keg (`?barril=B-014`) or every keg of a lot (`?lote=12`, the newest by default). */
export function useKegLabels() {
  const [params, setParams] = useSearchParams()
  const query = useQuery({ queryKey: queryKeys.kegs.labels(), queryFn: kegService.getLabels })

  const all = query.data ?? EMPTY
  const lots = toLotOptions(all)
  const kegCode = params.get('barril')
  const lotId = kegCode ? '' : (params.get('lote') ?? lots[0]?.value ?? '')

  return {
    labels: all.filter((label) => (kegCode ? label.code === kegCode : String(label.lot_id) === lotId)),
    lots,
    lotId,
    kegCode,
    loading: query.isPending,
    error: query.error,
    setLotId: (value) => setParams({ lote: value }, { replace: true }),
  }
}
