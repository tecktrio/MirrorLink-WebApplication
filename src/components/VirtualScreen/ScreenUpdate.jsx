import { useEffect, useRef, useState } from 'react'
import { GET_SCREEN_UPDATE_STATUS, UPDATE_SCREEN } from '../../serverRequests/ServerRequests'

export default function ScreenUpdate({ mirrorId, loginKey, media, disabled }) {
  const dialogRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [job, setJob] = useState(null)
  const [error, setError] = useState('')
  const preparing = job?.state === 'queued' || job?.state === 'preparing'
  const pending = preparing || ['switching', 'waiting', 'paused'].includes(job?.delivery)

  const publish = async () => {
    if (submitting) return
    setError('')
    setSubmitting(true)
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    setOpen(true)
    try {
      const result = await UPDATE_SCREEN(loginKey, mirrorId)
      setJob(result.update)
    } catch (err) {
      setJob(null)
      setError(err.message || 'Could not start the screen update.')
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (!open || !pending || submitting) return
    let stopped = false
    let timer
    const poll = async () => {
      try {
        const result = await GET_SCREEN_UPDATE_STATUS(loginKey, mirrorId)
        if (!stopped) {
          setJob(result.update)
          setError('')
        }
      } catch {
        if (!stopped) setError('Could not check progress. Retrying…')
      } finally {
        if (!stopped) timer = setTimeout(poll, 1500)
      }
    }

    timer = setTimeout(poll, 1000)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [open, pending, submitting, loginKey, mirrorId])

  const deliveryNotice = {
    switching: 'Media is ready. The updated feed will start at a clip boundary.',
    waiting: 'Media is ready. Waiting for the streaming worker to publish it.',
    paused: 'Media is ready. Resume playback to switch to the updated feed.',
    live: 'The updated timeline is live.',
    unchanged: 'Timeline published. This update did not change the currently active timeslot.',
    empty: 'Timeline published. No items are scheduled to play right now.',
    inactive: 'Timeline published. Activate this screen to start playback.',
    error: 'Media is ready, but the worker could not start the updated feed.',
  }[job?.delivery]
  const notice = {
    queued: 'Waiting for the streaming worker.',
    preparing: job?.stage === 'saving' ? 'Saving HLS segments…'
      : job?.stage === 'encoding' ? 'Converting media to HLS…' : 'Checking for reusable HLS media…',
    ready: deliveryNotice || 'Timeline published. The live feed switches when the current clip ends.',
    error: job?.error || 'The screen update failed.',
  }[job?.state]
  const hasItemCount = Number.isInteger(job?.total) && job.total > 0
  const percent = job?.state === 'ready' ? 100 : hasItemCount
    ? (job.percent ?? Math.floor(job.completed * 100 / job.total)) : undefined
  const currentItem = media.find(item => String(item._id) === job?.currentItemId)
  const failedItem = media.find(item => String(item._id) === job?.failedItemId)

  return (
    <>
      <button type="button" onClick={publish} disabled={disabled || submitting}
        className="shrink-0 cursor-pointer rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-bold text-black hover:bg-neutral-100 disabled:cursor-default disabled:opacity-60">
        Update Screen
      </button>

      <dialog ref={dialogRef} onClose={() => setOpen(false)} aria-labelledby="screen-update-title"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-neutral-200 bg-white p-5 text-neutral-900 shadow-xl backdrop:bg-black/50">
        <div className="flex items-start justify-between gap-4">
          <h3 id="screen-update-title" className="text-base font-bold">Update Screen</h3>
          <button type="button" onClick={() => dialogRef.current.close()}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-semibold hover:bg-neutral-100">
            Close
          </button>
        </div>
        <div role="status" aria-live="polite" className="mt-3 space-y-2 text-sm">
          {submitting ? <p>Submitting timeline…</p> : notice && <p>{notice}</p>}
          {currentItem && job?.state === 'preparing' && (
            <p className="truncate text-xs text-neutral-600">
              {currentItem.content_title}{job.quality ? ` · ${job.quality}` : ''}
            </p>
          )}
          {['ready', 'error'].includes(job?.state) && job.skipped > 0 && (
            <div className="space-y-1 text-xs text-amber-800">
              <p>{job.skipped} unavailable {job.skipped === 1 ? 'item' : 'items'} in the schedule{job.state === 'ready' ? ' skipped' : ''}.</p>
              {job.skippedItems?.length > 0 && (
                <ul className="space-y-1">
                  {job.skippedItems.map(item => (
                    <li key={item.id}>{item.timeslots.join(', ')} · Media ID <code className="break-all">{item.id}</code></li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {hasItemCount && <p className="text-xs text-neutral-600">{job.completed} of {job.total} items prepared</p>}
          {(job?.reused > 0 || job?.converted > 0) && (
            <p className="text-xs text-neutral-600">{job.reused} reused · {job.converted} converted</p>
          )}
          {(submitting || preparing || job?.state === 'ready') && (
            <div className="flex items-center gap-2">
              <progress aria-label="Timeline preparation progress" max={100}
                value={submitting ? undefined : percent} className="h-2 min-w-0 flex-1 accent-emerald-600" />
              {!submitting && percent !== undefined && <span className="tabular-nums text-xs">{percent}%</span>}
            </div>
          )}
          {failedItem && job?.state === 'error' && <p className="text-sm text-red-700">{failedItem.content_title}</p>}
          {error && <p className="text-sm text-red-700">{error}</p>}
        </div>
        {(submitting || pending) && <p className="mt-3 text-xs text-neutral-600">You can close this popup while the worker continues.</p>}
        {!submitting && !pending && (job?.state === 'error' || error) && (
          <button type="button" onClick={publish} className="mt-3 cursor-pointer rounded-md bg-black px-3 py-1.5 text-xs font-bold text-white">
            Retry update
          </button>
        )}
      </dialog>
    </>
  )
}
