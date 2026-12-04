import { ADMINISTRATOR_ROOT_URL } from './apiUrl'
import { trackUpload } from './requestLoading'

const MAX_MEDIA_SIZE = 5000 * 1024 * 1024
const SAMPLE_SIZE = 64 * 1024

class UploadRequestError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.status = status
  }
}

async function digest(blob, encoding) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))
  return encoding === 'hex'
    ? Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')
    : btoa(String.fromCharCode(...bytes))
}

function lookupSession(key) {
  const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
  try {
    let id = localStorage.getItem(key)
    if (!/^[0-9a-f]{32}$/.test(id || '')) {
      id = fresh()
      localStorage.setItem(key, id)
    }
    return id
  } catch {
    return fresh()
  }
}

function forgetSession(key, id) {
  try {
    if (localStorage.getItem(key) === id) localStorage.removeItem(key)
  } catch {
    // The current request can still finish when browser storage is unavailable.
  }
}

async function apiRequest(service, loginKey, uploadKey, data = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 120000)
  try {
    const response = await fetch(ADMINISTRATOR_ROOT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service, login_key: loginKey, upload_key: uploadKey, ...data }),
      signal: controller.signal,
    })
    const result = await response.json().catch(() => null)
    if (controller.signal.aborted) throw new UploadRequestError('The server timed out. Try resuming the upload.')
    if (!response.ok || !result) {
      throw new UploadRequestError(result?.status_text || 'The server could not process the upload.', response.status)
    }
    return result
  } catch (error) {
    if (controller.signal.aborted) throw new UploadRequestError('The server timed out. Try resuming the upload.')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

function sendPart(url, blob, checksum, progress, setActiveRequest) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('x-amz-checksum-sha256', checksum)
    let timer
    let stalled = false
    const watch = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        stalled = true
        xhr.abort()
      }, 120000)
    }
    xhr.upload.onprogress = event => {
      watch()
      progress(event.loaded)
    }
    xhr.onload = () => {
      clearTimeout(timer)
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new UploadRequestError('Storage rejected this part. Try resuming the upload.', xhr.status))
    }
    xhr.onerror = () => {
      clearTimeout(timer)
      reject(new UploadRequestError('The connection to storage dropped. Try resuming the upload.'))
    }
    xhr.onabort = () => {
      clearTimeout(timer)
      reject(stalled ? new UploadRequestError('The upload stalled. Try resuming.') : new DOMException('Part paused', 'AbortError'))
    }
    setActiveRequest(xhr)
    try {
      watch()
      xhr.send(blob)
    } catch (error) {
      clearTimeout(timer)
      reject(error)
    }
  })
}

export function uploadMedia({ loginKey, title, description, file, screenId, onProgress }) {
  return trackUpload(async report => {
    if (!file.size || file.size > MAX_MEDIA_SIZE) throw new Error('Choose a file no larger than 5,000 MB.')
    if (!window.crypto?.subtle) throw new Error('Open the web app over HTTPS to use resumable uploads.')

    const metadata = { filename: file.name, size: file.size, title, description, screen_id: screenId }
    const fingerprint = await digest(new Blob([
      JSON.stringify([file.name, file.size, file.lastModified]),
      file.slice(0, SAMPLE_SIZE),
      file.slice(Math.max(SAMPLE_SIZE, file.size - SAMPLE_SIZE)),
    ]), 'hex')
    const storageKey = 'mirrorlink-media-upload:' + await digest(new Blob([
      JSON.stringify([loginKey, metadata, fingerprint]),
    ]), 'hex')
    const uploadKey = lookupSession(storageKey)
    const request = (service, data) => apiRequest(service, loginKey, uploadKey, data)
    let paused = false
    let pauseVersion = 0
    let releasePause
    let activeRequest = null
    let percent = 0
    const controls = {
      pause() {
        if (paused) return
        paused = true
        pauseVersion += 1
        activeRequest?.abort()
        report('paused', percent, controls)
      },
      resume() {
        if (!paused) return
        paused = false
        report('uploading', percent, controls)
        releasePause?.()
      },
    }
    const waitForResume = async () => {
      while (paused) await new Promise(resolve => { releasePause = resolve })
      releasePause = null
    }
    const setProgress = bytes => {
      if (paused) return
      percent = Math.min(100, Math.floor(bytes * 100 / file.size))
      report('uploading', percent, controls)
      onProgress?.(Math.min(98, percent))
    }
    const retry = async (operation, allowPause = false) => {
      for (let failure = 0; ; ) {
        if (allowPause) await waitForResume()
        try {
          return await operation()
        } catch (error) {
          if (allowPause && (paused || error.name === 'AbortError')) continue
          const retryable = error instanceof TypeError || error.status === 0 ||
            error.status === 408 || error.status === 429 || error.status >= 500
          if (!retryable || failure >= 3) throw error
          failure += 1
          if (allowPause) report('retrying', percent, controls)
          await new Promise(resolve => setTimeout(resolve, 750 * 2 ** (failure - 1)))
        }
      }
    }

    try {
      const { part_size: partSize, uploaded } = await retry(() => request('StartMediaUpload', { ...metadata, fingerprint }))
      if (uploaded !== null) {
        let sent = Object.keys(uploaded).reduce((bytes, number) =>
          bytes + Math.min(partSize, file.size - (Number(number) - 1) * partSize), 0)
        setProgress(sent)
        for (let number = 1; (number - 1) * partSize < file.size; number += 1) {
          await waitForResume()
          const start = (number - 1) * partSize
          const blob = file.slice(start, start + partSize)
          const checksum = await digest(blob)
          if (uploaded[number]) {
            if (uploaded[number] !== checksum) {
              forgetSession(storageKey, uploadKey)
              throw new Error('The selected file does not match the saved upload. Start again with the correct file.')
            }
            continue
          }
          await retry(async () => {
            let signedPart
            let version
            do {
              await waitForResume()
              version = pauseVersion
              signedPart = await request('SignMediaUploadPart', { part_number: number, checksum })
            } while (version !== pauseVersion)
            try {
              await sendPart(signedPart.url, blob, checksum, loaded => setProgress(sent + loaded), xhr => { activeRequest = xhr })
            } finally {
              activeRequest = null
            }
          }, true)
          sent += blob.size
          setProgress(sent)
        }
        await waitForResume()
      }
      report('processing', 100)
      onProgress?.(99)
      const result = await retry(() => request('CompleteMediaUpload'))
      forgetSession(storageKey, uploadKey)
      onProgress?.(100)
      return result
    } catch (error) {
      if (error.status === 410) forgetSession(storageKey, uploadKey)
      throw error
    }
  })
}
