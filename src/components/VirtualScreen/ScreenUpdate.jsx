import { useEffect, useId, useRef, useState } from 'react'
import { GET_SCREEN_UPDATE_STATUS, UPDATE_SCREEN } from '../../serverRequests/ServerRequests'
import './ScreenUpdate.css'

const updatedAtFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function preparationPercent(job) {
  const completed = job?.completed ?? 0
  const total = job?.total
  const itemProgress = total > 0 ? completed * 100 / total : 0
  return Math.max(0, Math.min(99, Math.floor(Math.max(job?.percent ?? 0, itemProgress))))
}

export default function ScreenUpdate({ mirrorId, loginKey, disabled, children }) {
  const statusId = useId()
  const submitInFlight = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [job, setJob] = useState(null)
  const [publishError, setPublishError] = useState('')
  const [statusError, setStatusError] = useState('')
  const preparing = job?.state === 'queued' || job?.state === 'preparing'
  const updating = submitting || preparing
  const needsStatus = !job || preparing

  const publish = async () => {
    if (submitInFlight.current || preparing) return
    submitInFlight.current = true
    setSubmitting(true)
    setPublishError('')
    setStatusError('')
    try {
      const result = await UPDATE_SCREEN(loginKey, mirrorId)
      setJob(result.update)
    } catch (err) {
      setPublishError(err.message || 'Could not start the screen update.')
    } finally {
      submitInFlight.current = false
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (!loginKey || !needsStatus || submitting) return
    let stopped = false
    let timer
    const poll = async () => {
      try {
        const result = await GET_SCREEN_UPDATE_STATUS(loginKey, mirrorId)
        if (!stopped && !submitInFlight.current) {
          setJob(result.update)
          setStatusError('')
        }
      } catch {
        if (!stopped && !submitInFlight.current) {
          setStatusError('Could not check update progress. Retrying…')
        }
      } finally {
        if (!stopped) timer = setTimeout(poll, 1500)
      }
    }

    poll()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [needsStatus, submitting, loginKey, mirrorId])

  const updateLabel = submitting ? 'Starting publish…'
    : preparing ? `Publishing ${preparationPercent(job)}%`
    : 'Publish changes'
  const error = publishError || statusError ||
    (!updating && job?.state === 'error' ? job.error || 'The screen update failed.' : '')
  const lastUpdatedAt = job?.lastUpdatedAt
  const lastUpdate = lastUpdatedAt ? new Date(lastUpdatedAt) : null

  return (
    <div className="flex min-w-0 flex-col items-end gap-1">
      {error && <p id={statusId} role="status" className="text-right text-xs text-red-700">{error}</p>}
      <div className="screen-publish-actions">
        {children}
        <span aria-live="polite" className="inline-flex">
          <button type="button" onClick={publish} disabled={disabled || updating || !loginKey}
            aria-describedby={error ? statusId : undefined}
            className="ml-publish-screen-button inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-md border border-neutral-200 px-4 py-2 text-sm font-bold tabular-nums disabled:cursor-default">
            {updateLabel}
          </button>
        </span>
      </div>
      <p className="text-right text-xs text-neutral-600">
        Last updated at: {lastUpdate && Number.isFinite(lastUpdate.getTime())
          ? <time dateTime={lastUpdatedAt} title={job.lastUpdatedAtIsConfirmation ? 'Time the server first confirmed this older publish' : undefined}>
              {updatedAtFormat.format(lastUpdate)}
            </time>
          : 'Not recorded'}
      </p>
    </div>
  )
}
