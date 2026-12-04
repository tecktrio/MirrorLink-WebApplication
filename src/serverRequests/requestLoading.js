const listeners = new Set()
const uploads = new Map()
let pending = 0

export function subscribeToLoading(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function hasPendingRequests() {
  return pending > 0
}

export function getUploadProgress() {
  return uploads.values().next().value || null
}

function publish() {
  listeners.forEach(listener => listener())
}

export async function trackLoading(run) {
  pending += 1
  publish()
  try {
    return await run()
  } finally {
    pending -= 1
    publish()
  }
}

export function trackUpload(run) {
  const key = Symbol()
  let active = true
  const report = (stage, percent = null, controls = null) => {
    if (!active) return
    const previous = uploads.get(key)
    if (previous?.stage === stage && previous.percent === percent && previous.controls === controls) return
    uploads.set(key, { stage, percent, controls })
    publish()
  }
  return trackLoading(async () => {
    report('preparing')
    try {
      return await run(report)
    } finally {
      active = false
      uploads.delete(key)
    }
  })
}

export async function fetchWithLoading(url, options) {
  return trackLoading(async () => {
    const response = await fetch(url, options)
    // Existing API callers decide how to display HTTP failures and malformed responses.
    const body = await response.json().then(data => ({ data }), error => ({ error }))
    return {
      ok: response.ok,
      status: response.status,
      headers: response.headers,
      json: async () => {
        if ('error' in body) throw body.error
        return body.data
      },
    }
  })
}
