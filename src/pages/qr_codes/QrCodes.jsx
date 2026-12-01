import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'
import {
  DELETE_QR_FOLDER, GET_ALL_CONTENTS,
  LIST_QR_FOLDERS, SAVE_QR_FOLDER,
} from '../../serverRequests/ServerRequests'
import QrFrameEditor from './QrFrameEditor'
import { createMatrix, downloadArtwork, presetFrame } from './qrArtwork'
import './QrCodes.css'

const PAYMENT_SERVICES = ['Stripe', 'PayPal', 'Razorpay', 'MobilePay', 'Custom']
const itemKey = ({ kind, id }) => `${kind}:${id}`
const publicUrl = id => `${window.location.origin}/qr/${id}`

const folderPath = id => `/qr-codes/${id}`

function FolderIcon() {
  return <svg width="26" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
      fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
}

function FolderItemPreview({ entry, playable = false }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const url = entry?.url
  const video = /^(mp4|mov|webm|m4v|avi|mkv|ogv|video)/i.test(entry?.type || '') ||
    /\.(mp4|mov|webm|m4v|avi|mkv|ogv)(?:[?#]|$)/i.test(url || '')

  if (playable && video && url) {
    return <video className="qr-library-media" src={url} controls playsInline preload="none" aria-label={entry.title} />
  }

  return <span className="qr-file-preview" aria-hidden="true">
    {url && !video && failedUrl !== url
      ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} />
      : <span>{video ? '▶' : '—'}</span>}
  </span>
}

function useContentLibrary(loginKey) {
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
          url: item.content_url,
        })))
      })
      .catch(err => { if (active) setError(err.message || 'Could not load the library.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loginKey])

  return { library, loading, error }
}

function FolderContents({ folder, loginKey, busy, onChange }) {
  const { library, loading, error } = useContentLibrary(loginKey)
  const byKey = new Map(library.map(item => [itemKey(item), item]))

  return <div className="qr-editor">
    <section className="qr-panel" aria-labelledby="qr-contents-heading">
      <div className="qr-section-heading">
        <h2 id="qr-contents-heading">Folder contents</h2>
        <Link className="qr-button" to={`${folderPath(folder._id)}/library`}>Add from library</Link>
      </div>
      {loading && <p className="qr-muted" role="status">Loading library…</p>}
      {error && <p className="qr-error" role="alert">{error}</p>}
      {folder.items.length > 0 ? <ul className="qr-items qr-file-list" aria-label="Files in this folder">{folder.items.map(item => {
        const key = itemKey(item)
        const entry = byKey.get(key)
        const title = entry?.title || (loading || error ? 'Library item' : 'Unavailable library item')
        return <li key={key}>
          <div className="qr-file-details">
            <FolderItemPreview entry={entry} />
            <span><strong>{title}</strong><small>{entry?.type || item.kind}</small></span>
          </div>
          <button type="button" className="qr-button" disabled={busy} aria-label={`Remove ${title}`}
            onClick={() => onChange(folder.items.filter(ref => itemKey(ref) !== key))}>Remove</button>
        </li>
      })}</ul> : <p className="qr-muted">This folder is empty.</p>}
    </section>
  </div>
}

function FolderLibrary({ folder, loginKey, busy, onAdd }) {
  const { library, loading, error } = useContentLibrary(loginKey)
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState([])
  const existing = new Set(folder.items.map(itemKey))
  const capacity = Math.max(0, 100 - folder.items.length)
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
      <div><h1>Add from library</h1><p className="qr-muted">{folder.name}</p></div>
      <div className="qr-actions">
        <Link className="qr-button" to={folderPath(folder._id)}>Cancel</Link>
        <button type="button" className="qr-button qr-primary" disabled={busy || !selected.length || selected.length > capacity}
          onClick={() => onAdd(selected)}>{busy ? 'Adding…' : selected.length ? `Add selected (${selected.length})` : 'Add selected'}</button>
      </div>
    </header>
    <section className="qr-panel" aria-label="Content library">
      <label>Search the content library<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
      {selected.length >= capacity && <p className="qr-muted">This folder can hold up to 100 items.</p>}
      {loading && <p className="qr-muted" role="status">Loading library…</p>}
      {error && <p className="qr-error" role="alert">{error}</p>}
      {!loading && !error && (available.length > 0 ? <ul className="qr-library-grid">{available.map(entry => {
        const key = itemKey(entry)
        const checked = selectedKeys.has(key)
        return <li className="qr-library-card" key={key} data-selected={checked}>
          <FolderItemPreview entry={entry} playable />
          <label>
            <input type="checkbox" checked={checked} disabled={busy || (!checked && selected.length >= capacity)}
              onChange={() => toggle(entry)} />
            <span><strong>{entry.title}</strong><small>{entry.type}</small></span>
          </label>
        </li>
      })}</ul> : <p className="qr-muted">No matching items to add.</p>)}
    </section>
  </div>
}

function PaymentLinks({ payments, onChange }) {
  const [service, setService] = useState(PAYMENT_SERVICES[0])
  const update = (index, field, value) => onChange(payments.map((link, i) => i === index ? { ...link, [field]: value } : link))

  return <section className="qr-panel">
    <div><h3>Payment links</h3><p className="qr-muted">Add hosted checkout links from the services you use.</p></div>
    {payments.map((link, index) => <div className="qr-payment-row" key={index}>
      <label>Button text<input value={link.label} required maxLength={60}
        onChange={event => update(index, 'label', event.target.value)} /></label>
      <label>Checkout URL<input type="url" value={link.url} required maxLength={2048} placeholder="https://"
        onChange={event => update(index, 'url', event.target.value)} /></label>
      <button type="button" className="qr-button" onClick={() => onChange(payments.filter((_, i) => i !== index))}
        aria-label={`Remove payment link ${index + 1}`}>Remove</button>
    </div>)}
    <div className="qr-payment-picker">
      <label>Payment service<select value={service} onChange={event => setService(event.target.value)}>
        {PAYMENT_SERVICES.map(option => <option key={option}>{option}</option>)}
      </select></label>
      <button type="button" className="qr-button" disabled={payments.length >= 10}
        onClick={() => onChange([...payments, { label: service === 'Custom' ? 'Pay now' : `Pay with ${service}`, url: '' }])}>Add link</button>
    </div>
  </section>
}

function NewFolder({ busy, onSave }) {
  const [name, setName] = useState('')
  const id = useRef(null)
  const submit = event => {
    event.preventDefault()
    if (!name.trim() || busy) return
    id.current ||= window.crypto.randomUUID()
    onSave({ _id: id.current, name, items: [], payments: [], frame: presetFrame('content') }, true)
  }

  return <form className="qr-panel qr-create-form" onSubmit={submit}>
    <h1>New folder</h1>
    <label>Folder name<input value={name} maxLength={100} required autoFocus disabled={busy}
      onChange={event => setName(event.target.value)} /></label>
    <div className="qr-actions">
      <button className="qr-button qr-primary" type="submit" disabled={busy || !name.trim()}>{busy ? 'Creating…' : 'Create folder'}</button>
      <Link className="qr-button" to="/qr-codes">Cancel</Link>
    </div>
  </form>
}

function FolderQrSetup({ folder, busy, onSave, onDelete }) {
  const [draft, setDraft] = useState(folder)
  const url = publicUrl(folder._id)
  const matrix = useMemo(() => createMatrix(url), [url])
  const update = (field, value) => setDraft(current => ({ ...current, [field]: value }))

  return <form className="qr-editor" onSubmit={event => { event.preventDefault(); onSave({ ...draft, items: folder.items }) }}>
    <header className="qr-panel qr-section-heading">
      <div><h1>QR setup</h1><p className="qr-muted">{folder.name}</p></div>
      <button className="qr-button qr-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save QR setup'}</button>
    </header>
    <fieldset disabled={busy} className="qr-editor-grid">
      <div className="qr-editor">
        <section className="qr-panel">
          <h2>Folder details</h2>
          <label>Folder name<input value={draft.name} maxLength={100} required onChange={event => update('name', event.target.value)} /></label>
          <a href={url} className="qr-public-link" target="_blank" rel="noreferrer">Launch QR preview ↗</a>
        </section>
        <PaymentLinks payments={draft.payments} onChange={value => update('payments', value)} />
        <section className="qr-panel">
          <h2>Downloads</h2>
          <div className="qr-actions">
            <button className="qr-button" type="button" onClick={() => downloadArtwork(matrix, null, draft.name)}>Download QR</button>
            <button className="qr-button" type="button" onClick={() => downloadArtwork(matrix, draft.frame, draft.name)}>Download frame</button>
          </div>
          <div><button className="qr-button qr-danger" type="button" onClick={onDelete}>Delete folder</button></div>
        </section>
      </div>
      <QrFrameEditor frame={draft.frame} matrix={matrix} onChange={value => update('frame', value)} />
    </fieldset>
  </form>
}

export default function QrCodes() {
  const { getCookie } = useContext(CookieContext)
  const loginKey = getCookie('login_key')
  const { folderId, section } = useParams()
  const navigate = useNavigate()
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const page = folderId ? folderPath(folderId) + (section ? `/${section}` : '') : '/qr-codes'
  const folder = folders.find(entry => entry._id === folderId)
  const creating = folderId === 'new' && !section
  const editing = Boolean(folder && section === 'setup')
  const browsing = Boolean(folder && !section)
  const adding = Boolean(folder && section === 'library')

  useEffect(() => {
    let active = true
    LIST_QR_FOLDERS(loginKey)
      .then(result => { if (active) setFolders(result.data) })
      .catch(err => { if (active) setLoadError(err.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loginKey])

  const save = async (draft, create = false) => {
    if (pending) return
    setPending(true)
    setFeedback(null)
    try {
      const { data } = await SAVE_QR_FOLDER(loginKey, draft, create)
      setFolders(current => [data, ...current.filter(entry => entry._id !== data._id)])
      const destination = folderPath(data._id)
      setFeedback({ page: destination, message: create ? 'Folder created.' : editing ? 'QR setup saved.' : 'Folder contents updated.' })
      if (create || editing || adding) navigate(destination, { replace: create || adding })
    } catch (err) {
      setFeedback({ page, error: err.message })
    } finally {
      setPending(false)
    }
  }

  const removeFolder = async () => {
    if (pending || !window.confirm(`Delete “${folder.name}”? Its QR link will stop opening.`)) return
    setPending(true)
    setFeedback(null)
    try {
      await DELETE_QR_FOLDER(loginKey, folder._id)
      setFolders(current => current.filter(entry => entry._id !== folder._id))
      setFeedback({ page: '/qr-codes', message: 'Folder deleted.' })
      navigate('/qr-codes', { replace: true })
    } catch (err) {
      setFeedback({ page, error: err.message })
    } finally {
      setPending(false)
    }
  }

  return <div className="qr-workspace">
    {folderId && <nav className="qr-breadcrumb" aria-label="QR folder navigation">
      <Link to="/qr-codes">QR Codes</Link>
      {(editing || adding) && <><span aria-hidden="true">/</span><Link to={folderPath(folderId)}>{folder.name}</Link></>}
      {(creating || editing || browsing || adding) && <><span aria-hidden="true">/</span>
        <span aria-current="page">{creating ? 'New folder' : editing ? 'QR setup' : adding ? 'Add from library' : folder.name}</span></>}
    </nav>}
    {loadError && <p className="qr-error" role="alert">{loadError}</p>}
    {feedback?.page === page && (feedback.error
      ? <p className="qr-error" role="alert">{feedback.error}</p>
      : <p className="qr-status" role="status">{feedback.message}</p>)}
    {!folderId && <>
      <header className="qr-panel qr-section-heading">
        <div><h1>QR Codes</h1><p className="qr-muted">Share library content and payment links using one QR code per folder.</p></div>
        {!loading && !loadError && <Link className="qr-button qr-primary" to="/qr-codes/new">New folder</Link>}
      </header>
      {!loading && !loadError && <section className="qr-panel" aria-labelledby="qr-folders-heading">
        <h2 id="qr-folders-heading">Folders</h2>
        {folders.length ? <ul className="qr-folder-grid">{folders.map(entry =>
          <li key={entry._id}><Link className="qr-folder-button" to={folderPath(entry._id)}>
            <FolderIcon /><span><strong>{entry.name}</strong><small>{entry.items.length} {entry.items.length === 1 ? 'item' : 'items'}</small></span>
          </Link></li>
        )}</ul> : <p className="qr-muted">No saved folders yet.</p>}
      </section>}
    </>}
    {loading && <p className="qr-muted" role="status">Loading folders…</p>}
    {creating && !loading && !loadError && <NewFolder busy={pending} onSave={save} />}
    {browsing && <>
      <header className="qr-panel qr-section-heading">
        <h1>{folder.name}</h1>
        <div className="qr-actions">
          <a className="qr-button" href={publicUrl(folderId)} target="_blank" rel="noreferrer">Launch QR preview ↗</a>
          <Link className="qr-button qr-primary" to={`${folderPath(folderId)}/setup`}>Update QR setup</Link>
        </div>
      </header>
      <FolderContents key={folderId} folder={folder} loginKey={loginKey} busy={pending} onChange={items => save({ ...folder, items })} />
    </>}
    {adding && <FolderLibrary key={folderId} folder={folder} loginKey={loginKey} busy={pending}
      onAdd={items => save({ ...folder, items: [...folder.items, ...items] })} />}
    {editing && <FolderQrSetup key={folderId} folder={folder} busy={pending} onSave={save} onDelete={removeFolder} />}
    {folderId && !loading && !loadError && !creating && !browsing && !editing && !adding &&
      <section className="qr-panel"><h1>QR folder unavailable</h1><Link className="qr-public-link" to="/qr-codes">Back to folders</Link></section>}
  </div>
}
