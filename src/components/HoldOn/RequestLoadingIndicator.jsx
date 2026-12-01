import { useSyncExternalStore } from 'react'
import { hasPendingRequests, subscribeToLoading } from '../../serverRequests/requestLoading'
import HoldOn from './HoldOn'

export default function RequestLoadingIndicator() {
  const loading = useSyncExternalStore(subscribeToLoading, hasPendingRequests)
  return loading ? <HoldOn overlay /> : null
}
