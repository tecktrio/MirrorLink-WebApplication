import Skeleton, { SkeletonRows } from '../../components/Skeleton'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'
import {
  DELETE_QR_FOLDER,
  LIST_QR_FOLDERS, SAVE_QR_FOLDER,
} from '../../serverRequests/ServerRequests'
import QrFrameEditor from './QrFrameEditor'
import { readFrameImage } from './qrFrameImages'
import { PublicQrFolder } from './PublicQrFolder'
import { loadPublicQrFolder } from './loadPublicQrFolder'
import { createMatrix, downloadArtwork, frameElements, presetFrame } from './qrArtwork'
import ContentLibraryPicker, { FolderItemPreview, itemKey, useContentLibrary } from '../../components/ContentLibraryPicker/ContentLibraryPicker'
import './QrCodes.css'

const publicUrl = id => `${window.location.origin}/qr/${id}`

const folderPath = id => `/qr-codes/${id}`

function FolderIcon() {
  return <svg width="26" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
      fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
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
      {error && <p className="qr-error" role="alert">{error}</p>}
      {folder.items.length > 0 ? <ul className="qr-items qr-file-list" aria-label="Files in this folder">{folder.items.map(item => {
        const key = itemKey(item)
        const entry = byKey.get(key)
        const title = entry?.title || (loading || error ? 'Library item' : 'Unavailable library item')
        return <li key={key}>
          <div className="qr-file-details">
            {loading && !entry ? <Skeleton width={42} height={42} /> : <FolderItemPreview entry={entry} />}
            <span><strong>{loading && !entry ? <Skeleton width={128} /> : title}</strong><small>{entry?.type || item.kind}</small></span>
          </div>
          <button type="button" className="qr-button" disabled={busy} aria-label={`Remove ${title}`}
            onClick={() => onChange(folder.items.filter(ref => itemKey(ref) !== key))}>Remove</button>
        </li>
      })}</ul> : <p className="qr-muted">This folder is empty.</p>}
    </section>
  </div>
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

function FolderQrSetup({ folder, busy, onSave, onDelete, onPreview }) {
  const [draft, setDraft] = useState(() => ({ ...folder, frame: { ...folder.frame, elements: frameElements(folder.frame) } }))
  const [downloadError, setDownloadError] = useState('')
  const [preparingImage, setPreparingImage] = useState(false)
  const [preparingLogo, setPreparingLogo] = useState(false)
  const [logoError, setLogoError] = useState('')
  const url = publicUrl(folder._id)
  const matrix = useMemo(() => createMatrix(url), [url])
  const update = (field, value) => setDraft(current => ({ ...current, [field]: value }))

  const chooseLoadingLogo = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setLogoError('')
    setPreparingLogo(true)
    try {
      update('loading_logo', await readFrameImage(file, true))
    } catch (error) {
      setLogoError(error.message || 'Could not prepare the logo.')
    } finally {
      setPreparingLogo(false)
    }
  }

  const download = async framed => {
    setDownloadError('')
    try {
      await downloadArtwork(matrix, draft.frame, draft.name, framed)
    } catch (error) {
      setDownloadError(error.message || 'Could not prepare artwork.')
    }
  }

  return <form className="qr-editor" onSubmit={event => { event.preventDefault(); if (!busy && !preparingImage && !preparingLogo) onSave({ ...draft, items: folder.items }) }}>
    <header className="qr-panel qr-section-heading">
      <div><h1>QR setup</h1><p className="qr-muted">{folder.name}</p></div>
      <button className="qr-button qr-primary" type="submit" disabled={busy || preparingImage || preparingLogo}>{busy ? 'Saving…' : 'Save QR setup'}</button>
    </header>
    <fieldset disabled={busy} className="qr-editor-grid">
      <QrFrameEditor frame={draft.frame} matrix={matrix} onImporting={setPreparingImage} onChange={value => update('frame', value)}>
        <section className="qr-panel">
          <h2>Folder details</h2>
          <label>Folder name<input value={draft.name} maxLength={100} required onChange={event => update('name', event.target.value)} /></label>
          <button type="button" className="qr-button" onClick={onPreview}>Launch QR preview ↗</button>
        </section>
        <section className="qr-panel">
          <h2>Viewer loading logo</h2>
          <p className="qr-muted">Shown above the loading icon while visitors wait for an image or video.</p>
          {draft.loading_logo && <img src={draft.loading_logo} alt="Loading logo preview" width="96" height="64" style={{ objectFit: 'contain' }} />}
          <label>{draft.loading_logo ? 'Replace logo' : 'Upload business logo'}
            <input type="file" accept="image/png,image/jpeg" disabled={preparingLogo} onChange={chooseLoadingLogo} />
          </label>
          {draft.loading_logo && <div><button className="qr-button" type="button" disabled={preparingLogo}
            onClick={() => { setLogoError(''); update('loading_logo', '') }}>Remove logo</button></div>}
          {preparingLogo && <p role="status">Preparing logo…</p>}
          {logoError && <p role="alert">{logoError}</p>}
        </section>
        <section className="qr-panel">
          <h2>Downloads</h2>
          <div className="qr-actions">
            <button className="qr-button" type="button" onClick={() => download(false)}>Download QR</button>
            <button className="qr-button" type="button" disabled={preparingImage} onClick={() => download(true)}>Download frame</button>
          </div>
          {downloadError && <p role="alert">{downloadError}</p>}
          <div><button className="qr-button qr-danger" type="button" onClick={onDelete}>Delete folder</button></div>
        </section>
      </QrFrameEditor>
    </fieldset>
  </form>
}

export default function QrCodes() {
  const { getCookie } = useContext(CookieContext)
  const loginKey = getCookie('login_key')
  const siteId = getCookie('site_id')
  const { folderId, section } = useParams()
  const navigate = useNavigate()
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [preview, setPreview] = useState(null)
  const previewDialog = useRef(null)
  const previewStage = useRef(null)
  const page = folderId ? folderPath(folderId) + (section ? `/${section}` : '') : '/qr-codes'
  const visibleFolders = siteId ? folders.filter(entry => entry.site_id === siteId) : folders
  const folder = folders.find(entry => entry._id === folderId)
  const creating = folderId === 'new' && !section
  const editing = Boolean(folder && section === 'setup')
  const browsing = Boolean(folder && !section)
  const adding = Boolean(folder && section === 'library')

  const launchPreview = () => {
    if (!previewDialog.current?.showModal) {
      window.open(publicUrl(folderId), '_blank', 'noopener,noreferrer')
      return
    }
    previewDialog.current.showModal()
    // Keep the fullscreen request in the launch click, before fetching media.
    if (document.fullscreenEnabled) {
      previewStage.current.requestFullscreen().catch(() => {})
    }
    setPreview({
      id: folderId,
      result: loadPublicQrFolder(folderId).then(folder => ({ folder }), error => ({ error })),
    })
  }

  const finishPreview = () => {
    if (document.fullscreenElement === previewStage.current) {
      document.exitFullscreen().catch(() => {})
    }
    setPreview(null)
  }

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
      const { data } = await SAVE_QR_FOLDER(loginKey, draft, create, create ? siteId : undefined)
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
        <div><h1>QR Codes</h1><p className="qr-muted">Share folder contents with one QR code per folder.</p></div>
        {!loading && !loadError && <Link className="qr-button qr-primary" to="/qr-codes/new">New folder</Link>}
      </header>
      {!loading && !loadError && <section className="qr-panel" aria-labelledby="qr-folders-heading">
        <h2 id="qr-folders-heading">Folders</h2>
        {visibleFolders.length ? <ul className="qr-folder-grid">{visibleFolders.map(entry =>
          <li key={entry._id}><Link className="qr-folder-button" to={folderPath(entry._id)}>
            <FolderIcon /><span><strong>{entry.name}</strong><small>{entry.items.length} {entry.items.length === 1 ? 'item' : 'items'}</small></span>
          </Link></li>
        )}</ul> : <p className="qr-muted">No QR folders at this site.</p>}
      </section>}
    </>}
    {loading && !creating && <SkeletonRows label="Loading folders" />}
    {creating && !loadError && <NewFolder busy={pending || loading} onSave={save} />}
    {browsing && <>
      <header className="qr-panel qr-section-heading">
        <h1>{folder.name}</h1>
        <div className="qr-actions">
          <button type="button" className="qr-button" onClick={launchPreview}>Launch QR preview ↗</button>
          <Link className="qr-button qr-primary" to={`${folderPath(folderId)}/setup`}>Update QR setup</Link>
        </div>
      </header>
      <FolderContents key={folderId} folder={folder} loginKey={loginKey} busy={pending} onChange={items => save({ ...folder, items })} />
    </>}
    {adding && <ContentLibraryPicker key={folderId} title="Add from library" destination={folder.name}
      cancelPath={folderPath(folderId)} existingItems={folder.items} capacity={Math.max(0, 100 - folder.items.length)}
      limitMessage="This folder can hold up to 100 items." loginKey={loginKey} busy={pending}
      onAdd={items => save({ ...folder, items: [...folder.items, ...items] })} />}
    {editing && <FolderQrSetup key={folderId} folder={folder} busy={pending} onSave={save} onDelete={removeFolder} onPreview={launchPreview} />}
    {folderId && !loading && !loadError && !creating && !browsing && !editing && !adding &&
      <section className="qr-panel"><h1>QR folder unavailable</h1><Link className="qr-public-link" to="/qr-codes">Back to folders</Link></section>}
    {createPortal(
      <dialog ref={previewDialog} className="qr-preview-dialog ml-drawer-panel" aria-label="QR folder preview" onClose={finishPreview}>
        <div ref={previewStage} className="qr-preview-stage">
          {preview && <PublicQrFolder folderId={preview.id} initialResult={preview.result} fullscreenTarget={previewStage} />}
          <button type="button" className="qr-fullscreen-button qr-preview-close" aria-label="Close QR preview"
            onClick={() => previewDialog.current.close()}>×</button>
        </div>
      </dialog>, document.body)}
  </div>
}
