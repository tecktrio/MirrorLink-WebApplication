const listeners = new Set()
let pending = 0

export function subscribeToLoading(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function hasPendingRequests() {
  return pending > 0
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
