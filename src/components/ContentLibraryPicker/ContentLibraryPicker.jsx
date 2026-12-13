import { SkeletonRows, LoadingMedia } from '../Skeleton'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GET_ALL_CONTENTS } from '../../serverRequests/ServerRequests'
import '../../pages/qr_codes/QrCodes.css'

export const itemKey = ({ kind, id }) => `${kind}:${id}`

export function FolderItemPreview({ entry, playable = false }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const url = entry?.url
  const video = /^(mp4|mov|webm|m4v|avi|mkv|ogv|video)/i.test(entry?.type || '') ||
    /\.(mp4|mov|webm|m4v|avi|mkv|ogv)(?:[?#]|$)/i.test(url || '')

  if (playable && video && url) {
    return <video className="qr-library-media" src={url} controls playsInline preload="none" aria-label={entry.title} />
  }

  return <span className="qr-file-preview" aria-hidden="true">
    {url && !video && failedUrl !== url
      ? <LoadingMedia src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} />
      : <span>{video ? '▶' : '—'}</span>}
  </span>
}

export function useContentLibrary(loginKey) {
  const [library, setLibrary] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    GET_ALL_CONTENTS(loginKey)
      .then(({ data }) => {
        if (!active) return
        setLibrary((data || []).map(item => ({
          kind: item.is_menu ? 'menu' : 'media',
          id: item._id,
          title: item.content_title || 'Untitled content',
          type: item.content_format || 'Media',
          url: item.thumbnail_url || item.preview_url || item.content_url,
        })))
      })
      .catch(err => { if (active) setError(err.message || 'Could not load the library.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loginKey])

  return { library, loading, error }
}

export default function ContentLibraryPicker({ waitingForScreen = false, title, destination, cancelPath, existingItems, capacity = Infinity, limitMessage, loginKey, busy, onAdd }) {
  const { library, loading, error } = useContentLibrary(loginKey)
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState([])
  const existing = new Set(existingItems.map(itemKey))
  const selected = selection.filter(item => !existing.has(itemKey(item)))
  const selectedKeys = new Set(selected.map(itemKey))
  const available = library.filter(item => !existing.has(itemKey(item)) &&
    item.title.toLowerCase().includes(query.trim().toLowerCase()))

  const toggle = entry => {
    const key = itemKey(entry)
    if (selectedKeys.has(key)) setSelection(current => current.filter(item => itemKey(item) !== key))
    else if (selected.length < capacity) setSelection(current => [...current, { kind: entry.kind, id: entry.id }])
  }

  return <div className="qr-editor">
    <header className="qr-panel qr-section-heading">
      <div><h1>{title}</h1><p className="qr-muted">{destination}</p></div>
      <div className="qr-actions">
        <Link className="qr-button" to={cancelPath}>Cancel</Link>
        <button type="button" className="qr-button qr-primary" disabled={waitingForScreen || busy || !selected.length || selected.length > capacity}
          onClick={() => onAdd(selected)}>{busy ? 'Adding…' : selected.length ? `Add selected (${selected.length})` : 'Add selected'}</button>
      </div>
    </header>
    <section className="qr-panel" aria-label="Content library">
      <label>Search the content library<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
      {selected.length >= capacity && <p className="qr-muted">{limitMessage}</p>}
      {error && <p className="qr-error" role="alert">{error}</p>}
      {loading && <SkeletonRows />}
      {!loading && !error && (available.length > 0 ? <ul className="qr-library-grid">{available.map(entry => {
        const key = itemKey(entry)
        const checked = selectedKeys.has(key)
        return <li className="qr-library-card" key={key} data-selected={checked}>
          <FolderItemPreview entry={entry} playable />
          <label>
            <input type="checkbox" checked={checked} disabled={waitingForScreen || busy || (!checked && selected.length >= capacity)}
              onChange={() => toggle(entry)} />
            <span><strong>{entry.title}</strong><small>{entry.type}</small></span>
          </label>
        </li>
      })}</ul> : <p className="qr-muted">No matching items to add.</p>)}
    </section>
  </div>
}

