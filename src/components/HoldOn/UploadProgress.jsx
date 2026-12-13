import { useSyncExternalStore } from 'react'
import { getUploadProgress, subscribeToLoading } from '../../serverRequests/requestLoading'
import './HoldOn.css'

export default function UploadProgress() {
  const upload = useSyncExternalStore(subscribeToLoading, getUploadProgress)
  if (!upload) return null
  const status = {
    preparing: 'Preparing your file…',
    uploading: 'Uploading your file…',
    processing: 'Upload sent. Processing on the server…',
    paused: 'Upload paused',
    retrying: 'Connection interrupted. Retrying…',
  }[upload.stage]

  return (
      <div role="status" className="hold-on-upload">
        <span>{status}</span>
        <progress aria-label="File upload progress" max={100} value={upload.percent ?? undefined} />
        {upload.stage !== 'processing' && upload.percent !== null && <span>{upload.percent}%</span>}
        {upload.controls && (
          <button type="button" className="hold-on-upload-control"
            onClick={upload.stage === 'paused' ? upload.controls.resume : upload.controls.pause}>
            {upload.stage === 'paused' ? 'Resume upload' : 'Pause upload'}
          </button>
        )}
      </div>
  )
}
