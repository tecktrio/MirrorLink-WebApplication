export default function HoldOn({ overlay = false, upload = null }) {
  const status = upload && {
    preparing: 'Preparing your file…',
    uploading: 'Uploading your file…',
    processing: 'Upload sent. Processing on the server…',
    paused: 'Upload paused',
    retrying: 'Connection interrupted. Retrying…',
  }[upload.stage]

  return <div className={overlay ? 'hold-on hold-on-overlay' : 'hold-on'} role="status" aria-label={upload ? undefined : 'Loading'}>
    {upload && (
      <div className="hold-on-upload">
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
    )}
  </div>
}
