import Skeleton, { SkeletonRows } from '../../components/Skeleton'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadPublicQrFolder } from './loadPublicQrFolder'
import './PublicQrFolder.css'

function SlideMedia({ item, onRetry }) {
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [usingFallback, setUsingFallback] = useState(false)
  const url = usingFallback ? item.fallback_url : item.url
  const fail = () => {
    if (!usingFallback && item.fallback_url && item.fallback_url !== item.url) {
      setUsingFallback(true)
      setLoading(true)
    } else {
      setFailed(true)
    }
  }

  if (failed) {
    return <div className="qr-media-error" role="alert">
      <p>Could not load {item.title || 'this item'}.</p>
      <button className="qr-button" type="button" onClick={onRetry}>Try again</button>
    </div>
  }

  if (item.video) {
    return <video controls playsInline preload="none" key={url} src={url} aria-label={item.title} onError={fail} />
  }

  return <>
    <img key={url} src={url} alt={item.title} onLoad={() => setLoading(false)} onError={fail} />
    {loading && <div className="qr-image-loading"><Skeleton height="100%" /></div>}
  </>
}

function FolderContentViewer({ items, onRetry }) {
  const [index, setIndex] = useState(0)
  const touchStart = useRef(null)
  const lastIndex = items.length - 1
  const item = items[index]
  const move = direction => setIndex(current => Math.max(0, Math.min(lastIndex, current + direction)))

  const startSwipe = event => {
    touchStart.current = null
    if (!lastIndex || event.touches.length !== 1) return
    const touch = event.touches[0]
    if (item.video && touch.clientY >= event.currentTarget.getBoundingClientRect().bottom - 56) return
    touchStart.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY }
  }

  const finishSwipe = event => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const end = Array.from(event.changedTouches).find(touch => touch.identifier === start.id)
    if (!end) return
    const dx = end.clientX - start.x
    const dy = end.clientY - start.y
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1)
  }

  return <div className="qr-public-viewer" data-video={Boolean(item.video)}>
    <article className="qr-public-slide" key={`${item.kind}:${item.id}`}
      onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchCancel={() => { touchStart.current = null }}>
      <h2 className="qr-public-sr-only">{item.title}</h2>
      <SlideMedia item={item} onRetry={onRetry} />
    </article>
    {lastIndex > 0 && <nav className="qr-slide-nav" aria-label="Folder content navigation">
      <button type="button" className="qr-slide-arrow" disabled={index === 0}
        aria-label="Previous content" onClick={() => move(-1)}>←</button>
      <span aria-live="polite">{index + 1} / {items.length}</span>
      <button type="button" className="qr-slide-arrow" disabled={index === lastIndex}
        aria-label="Next content" onClick={() => move(1)}>→</button>
    </nav>}
  </div>
}

function PublicQrFolder({ folderId, initialResult }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    initialResult.then(value => { if (active) setResult(value) })
    return () => { active = false }
  }, [initialResult])

  const retry = async () => {
    setResult(null)
    try {
      setResult({ folder: await loadPublicQrFolder(folderId) })
    } catch (error) {
      setResult({ error })
    }
  }

  const folder = result?.folder
  return <main className="qr-public-page">
    <div className="qr-public-inner">
      {!result ? <SkeletonRows label="Loading folder" /> : result.error ? <section className="qr-panel">
        <p role="alert">{result.error.message}</p>
        <div><button className="qr-button qr-primary" type="button" onClick={retry}>Try again</button></div>
      </section> : <>
        <h1 className={folder.items.length > 0 ? 'qr-public-sr-only' : undefined}>{folder.name}</h1>
        {folder.items.length > 0 && <FolderContentViewer key={folderId} items={folder.items} onRetry={retry} />}
        {folder.items.length === 0 && <p className="qr-muted">There is no content in this folder yet.</p>}
      </>}
    </div>
  </main>
}

export function mountPublicQrFolder(container, folderId, initialResult) {
  createRoot(container).render(<PublicQrFolder folderId={folderId} initialResult={initialResult} />)
}
