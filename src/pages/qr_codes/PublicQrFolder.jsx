import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadPublicQrFolder } from './loadPublicQrFolder'
import './PublicQrFolder.css'

function LoadingIndicator({ label, logo }) {
  return <div className="qr-media-loading" role="status">
    <div className="qr-media-loading-stack">
      {logo && <img className="qr-media-logo" src={logo} alt="" />}
      <span className="qr-media-spinner" aria-hidden="true" />
    </div>
    <span className="qr-public-sr-only">{label}</span>
  </div>
}

function SlideMedia({ item, loadingLogo, onRetry }) {
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [usingFallback, setUsingFallback] = useState(false)
  const url = usingFallback ? item.fallback_url : item.url
  const ready = () => setLoading(false)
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

  return <>
    {item.video
      ? <video key={url} src={url} controls playsInline preload="auto" aria-label={item.title}
          onLoadedData={ready} onCanPlay={ready} onPlaying={ready}
          onWaiting={() => setLoading(true)} onError={fail} />
      : <img key={url} src={url} alt={item.title} onLoad={ready} onError={fail} />}
    {loading && <LoadingIndicator logo={loadingLogo} label={`Loading ${item.title || 'content'}…`} />}
  </>
}

function FolderContentViewer({ items, loadingLogo, onRetry, onToggleKiosk }) {
  const [index, setIndex] = useState(0)
  const touchStart = useRef(null)
  const lastTap = useRef(null)
  const lastTouchEnd = useRef(0)
  const lastIndex = items.length - 1
  const item = items[index]
  const move = direction => setIndex(current => Math.max(0, Math.min(lastIndex, current + direction)))

  const isMediaControl = (target, slide, y) =>
    target.closest?.('button') || (item.video && y >= slide.getBoundingClientRect().bottom - 56)

  const startSwipe = event => {
    touchStart.current = null
    if (event.touches.length !== 1) {
      lastTap.current = null
      return
    }
    const touch = event.touches[0]
    if (isMediaControl(event.target, event.currentTarget, touch.clientY)) return
    touchStart.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY, at: Date.now() }
  }

  const finishSwipe = event => {
    lastTouchEnd.current = Date.now()
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const end = Array.from(event.changedTouches).find(touch => touch.identifier === start.id)
    if (!end) return
    const dx = end.clientX - start.x
    const dy = end.clientY - start.y
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      lastTap.current = null
      move(dx < 0 ? 1 : -1)
      return
    }
    const at = lastTouchEnd.current
    const previous = lastTap.current
    lastTap.current = null
    if (Math.hypot(dx, dy) > 16 || at - start.at > 300) return
    if (previous && at - previous.at <= 350 &&
        Math.hypot(end.clientX - previous.x, end.clientY - previous.y) <= 32) {
      onToggleKiosk()
    } else {
      lastTap.current = { at, x: end.clientX, y: end.clientY }
    }
  }

  const handleDoubleClick = event => {
    if (Date.now() - lastTouchEnd.current < 500 ||
        isMediaControl(event.target, event.currentTarget, event.clientY)) return
    event.preventDefault()
    onToggleKiosk()
  }

  return <div className="qr-public-viewer" data-video={Boolean(item.video)}>
    <article className="qr-public-slide" key={`${item.kind}:${item.id}`}
      onDoubleClick={handleDoubleClick}
      onTouchStart={startSwipe} onTouchEnd={finishSwipe}
      onTouchCancel={() => { touchStart.current = null; lastTap.current = null }}>
      <h2 className="qr-public-sr-only">{item.title}</h2>
      <SlideMedia item={item} loadingLogo={loadingLogo} onRetry={onRetry} />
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

export function PublicQrFolder({ folderId, initialResult, fullscreenTarget }) {
  const [result, setResult] = useState(null)
  const page = useRef(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(document.fullscreenElement === (fullscreenTarget?.current || page.current))
    updateFullscreen()
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [fullscreenTarget])

  const toggleFullscreen = async () => {
    if (!document.fullscreenEnabled) return
    const target = fullscreenTarget?.current || page.current
    setFullscreenError(false)
    try {
      if (document.fullscreenElement === target) {
        await document.exitFullscreen()
      } else {
        await target.requestFullscreen()
      }
    } catch {
      setFullscreenError(true)
    }
  }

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
  return <main ref={page} className="qr-public-page">
    <div className="qr-public-inner">
      {!result ? <LoadingIndicator label="Loading folder…" /> : result.error ? <section className="qr-panel">
        <p role="alert">{result.error.message}</p>
        <div><button className="qr-button qr-primary" type="button" onClick={retry}>Try again</button></div>
      </section> : <>
        <h1 className={folder.items.length > 0 ? 'qr-public-sr-only' : undefined}>{folder.name}</h1>
        {folder.items.length > 0 && <FolderContentViewer key={folderId} items={folder.items} loadingLogo={folder.loading_logo}
          onRetry={retry} onToggleKiosk={toggleFullscreen} />}
        {folder.items.length === 0 && <p className="qr-muted">There is no content in this folder yet.</p>}
      </>}
    </div>
    {folder?.items.length > 0 && document.fullscreenEnabled && (
      <button className="qr-fullscreen-button" type="button" onClick={toggleFullscreen}
        aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        title={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={fullscreen ? 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5'} />
        </svg>
      </button>
    )}
    {fullscreenError && <p className="qr-fullscreen-message" role="status">Fullscreen is unavailable in this browser window.</p>}
  </main>
}

export function mountPublicQrFolder(container, folderId, initialResult) {
  createRoot(container).render(<PublicQrFolder folderId={folderId} initialResult={initialResult} />)
}
