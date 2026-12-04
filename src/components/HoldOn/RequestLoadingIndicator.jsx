import { useSyncExternalStore } from 'react'
import { getUploadProgress, hasPendingRequests, subscribeToLoading } from '../../serverRequests/requestLoading'
import HoldOn from './HoldOn'

export default function RequestLoadingIndicator() {
  const loading = useSyncExternalStore(subscribeToLoading, hasPendingRequests)
  const upload = useSyncExternalStore(subscribeToLoading, getUploadProgress)
  return loading ? <HoldOn overlay upload={upload} /> : null
}
