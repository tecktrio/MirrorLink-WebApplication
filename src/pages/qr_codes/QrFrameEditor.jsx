import { useEffect, useRef, useState } from 'react'
import { loadFrameImages, readFrameImage } from './qrFrameImages'
import {
  clampPosition, codeElement, DEFAULT_CODE_MARGIN, drawFrame, frameElements, frameImageSources,
  frameDimensions, hasReadableCodeColors, hitTest, MAX_FRAME_ELEMENTS, MAX_FRAME_SIZE, MIN_CODE_SIZE,
  MIN_FRAME_SIZE, positionLimits, presetFrame, resizeFrame,
} from './qrArtwork'

function FrameSizeControls({ width, height, onResize, disabled }) {
  const [widthInput, setWidthInput] = useState(String(width))
  const [heightInput, setHeightInput] = useState(String(height))
  const nextWidth = Number(widthInput)
  const nextHeight = Number(heightInput)
  const validDimension = value => Number.isInteger(value) && value >= MIN_FRAME_SIZE && value <= MAX_FRAME_SIZE
  const changed = nextWidth !== width || nextHeight !== height
  const canApply = !disabled && changed && validDimension(nextWidth) && validDimension(nextHeight)
  const apply = () => {
    if (canApply) onResize(nextWidth, nextHeight)
  }

  const applyOnEnter = event => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    apply()
  }

  return <fieldset className="qr-code-style">
    <legend>Template size</legend>
    <div className="qr-text-controls">
      <label>Template width (px)<input inputMode="numeric" value={widthInput} onKeyDown={applyOnEnter}
        onChange={event => setWidthInput(event.target.value)} /></label>
      <label>Template height (px)<input inputMode="numeric" value={heightInput} onKeyDown={applyOnEnter}
        onChange={event => setHeightInput(event.target.value)} /></label>
    </div>
    <p className="qr-muted">200–1600 px per side. Elements stay inside the resized template.</p>
    <button type="button" className="qr-button" disabled={!canApply} onClick={apply}>Apply template size</button>
  </fieldset>
}

export default function QrFrameEditor({ frame, matrix, onChange, onImporting, children }) {
  const canvasRef = useRef(null)
  const drag = useRef(null)
  const [selected, setSelected] = useState('code')
  const elements = frameElements(frame)
  const selection = selected === 'code' ? codeElement(frame) : elements[selected]
  const { width, height } = frameDimensions(frame)
  const limits = selection && positionLimits(selection, frame)
  const [images, setImages] = useState(() => new Map())
  const activeImageSources = useRef(null)
  const [imageError, setImageError] = useState('')
  const [importing, setImporting] = useState(false)
  const latestFrame = useRef(frame)
  const { backgroundImage } = frame
  const codeMargin = frame.codeMargin ?? DEFAULT_CODE_MARGIN

  useEffect(() => {
    latestFrame.current = frame
  }, [frame])

  useEffect(() => () => { activeImageSources.current = null }, [])

  useEffect(() => {
    const sources = frameImageSources(frame)
    const previous = activeImageSources.current
    if (previous && sources.length === previous.length && sources.every((source, index) => source === previous[index])) return
    activeImageSources.current = sources
    loadFrameImages(sources)
      .then(result => { if (activeImageSources.current === sources) setImages(result) })
      .catch(error => { if (activeImageSources.current === sources) setImageError(error.message) })
  }, [frame])

  const updateElement = (index, changes) => {
    const item = index === 'code' ? codeElement(frame) : elements[index]
    const next = { ...item, ...changes }
    if (index === 'code') next.width = next.height = next.size
    const position = clampPosition(next, next.x, next.y, frame)
    if (index === 'code') {
      onChange({ ...frame, codeSize: next.size, codePosition: position })
    } else {
      onChange({ ...frame, elements: elements.map((element, i) => i === index ? { ...next, ...position } : element) })
    }
  }

  const addText = () => {
    onChange({ ...frame, elements: [...elements, {
      type: 'text', text: 'New text', color: frame.ink ?? '#202347', size: 32, weight: 500, x: Math.round(width / 2), y: Math.round(height * 0.15),
    }] })
    setSelected(elements.length)
  }

  const removeElement = () => {
    onChange({ ...frame, elements: elements.filter((_, i) => i !== selected) })
    setSelected('code')
  }

  const importImage = async (event, field) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setImporting(true)
    onImporting(true)
    setImageError('')
    try {
      const source = await readFrameImage(file, field === 'image')
      const current = latestFrame.current
      if (field === 'image') {
        const items = frameElements(current)
        if (items.length >= MAX_FRAME_ELEMENTS) return
        const dimensions = frameDimensions(current)
        const image = { type: 'image', source, width: 200, height: 120 }
        const position = clampPosition(image, dimensions.width / 2, dimensions.height * 0.15, current)
        onChange({ ...current, elements: [...items, { ...image, ...position }] })
        setSelected(items.length)
      } else {
        onChange({ ...current, [field]: source })
      }
    } catch (error) {
      setImageError(error.message)
    } finally {
      setImporting(false)
      onImporting(false)
    }
  }

  useEffect(() => {
    drawFrame(canvasRef.current, matrix, frame, selected, images)
  }, [frame, matrix, selected, images])

  const canvasPoint = event => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * width,
      y: ((event.clientY - rect.top) / rect.height) * height,
    }
  }

  const startDrag = event => {
    if (!event.isPrimary || event.button !== 0) return
    const point = canvasPoint(event)
    const target = hitTest(event.currentTarget, frame, point.x, point.y)
    if (target === null) return
    const position = target === 'code' ? codeElement(frame) : elements[target]
    drag.current = { target, offsetX: point.x - position.x, offsetY: point.y - position.y }
    setSelected(target)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDrag = event => {
    if (!event.isPrimary || !drag.current) return
    const { target, offsetX, offsetY } = drag.current
    const { x, y } = canvasPoint(event)
    updateElement(target, { x: x - offsetX, y: y - offsetY })
  }

  const endDrag = event => {
    if (event.isPrimary) drag.current = null
  }

  return <>
    <aside className="qr-panel qr-preview-panel" aria-labelledby="qr-preview-heading">
      <h2 id="qr-preview-heading">Frame preview</h2>
      <canvas ref={canvasRef} className="qr-preview" width={width} height={height}
        style={{ '--qr-preview-ratio': width / height }}
        role="img" aria-label="Preview of the downloadable QR frame"
        onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={endDrag} />
    </aside>
    <div className="qr-editor qr-edit-controls">
      <section className="qr-panel" aria-labelledby="qr-frame-heading">
        <div>
          <h3 id="qr-frame-heading">QR frame</h3>
          <p className="qr-muted">Use the position sliders or drag an element in the desktop preview.</p>
        </div>
        <div className="qr-presets" aria-label="Frame presets">
          <button type="button" className="qr-button" disabled={importing} onClick={() => { setSelected('code'); onChange(resizeFrame(presetFrame('content'), width, height)) }}>Content preset</button>
          <button type="button" className="qr-button" disabled={importing} onClick={() => { setSelected('code'); onChange(resizeFrame(presetFrame('minimal'), width, height)) }}>Plain preset</button>
        </div>
        <FrameSizeControls key={`${width}x${height}`} width={width} height={height} disabled={importing}
          onResize={(nextWidth, nextHeight) => onChange(resizeFrame(frame, nextWidth, nextHeight))} />
        <fieldset className="qr-code-style">
          <legend>Frame elements</legend>
          <div className="qr-actions">
            <button type="button" className="qr-button" disabled={importing || elements.length >= MAX_FRAME_ELEMENTS}
              onClick={addText}>Add text</button>
            <label className="qr-element-file">Add image
              <input type="file" aria-label="Add image" accept="image/png,image/jpeg"
                disabled={importing || elements.length >= MAX_FRAME_ELEMENTS} onChange={event => importImage(event, 'image')} />
            </label>
          </div>
          {elements.length >= MAX_FRAME_ELEMENTS && <p className="qr-muted">This frame has reached its {MAX_FRAME_ELEMENTS}-element limit.</p>}
          <label>Edit element<select value={selected} onChange={event => setSelected(event.target.value === 'code' ? 'code' : Number(event.target.value))}>
            <option value="code">QR code</option>
            {elements.map((item, index) => <option key={index} value={index}>
              {item.type === 'text' ? `Text ${index + 1} · ${item.text.slice(0, 30)}` : `Image ${index + 1}`}
            </option>)}
          </select></label>
          {selection?.type === 'text' && <>
            <label>Text<input value={selection.text} maxLength={120}
              onChange={event => updateElement(selected, { text: event.target.value })} /></label>
            <label>Text color<input type="color" value={selection.color}
              onChange={event => updateElement(selected, { color: event.target.value })} /></label>
            <label>Text weight<select value={selection.weight} onChange={event => updateElement(selected, { weight: Number(event.target.value) })}>
              <option value={500}>Regular</option><option value={700}>Bold</option>
            </select></label>
          </>}
          {selection && (selection.type === 'image'
            ? [['width', 'Image width', 24, width], ['height', 'Image height', 24, height]]
            : [['size', selection.type === 'code' ? 'QR size' : 'Text size', selection.type === 'code' ? MIN_CODE_SIZE : 12, selection.type === 'code' ? Math.min(width, height) : 80]]
          ).map(([key, label, min, max]) =>
            <label key={key}>{label} ({selection[key]} px)
              <input type="range" min={min} max={max} value={selection[key]}
                onChange={event => updateElement(selected, { [key]: Number(event.target.value) })} />
            </label>
          )}
          {limits && [['x', 'Horizontal position', limits.minX, limits.maxX], ['y', 'Vertical position', limits.minY, limits.maxY]].map(([axis, label, min, max]) =>
            <label key={axis}>{label}
              <input type="range" min={min} max={max} value={selection[axis]}
                onChange={event => updateElement(selected, { [axis]: Number(event.target.value) })} />
            </label>
          )}
          {selection && selected !== 'code' && <button type="button" className="qr-button qr-danger"
            onClick={removeElement}>Remove element</button>}
        </fieldset>
        <label>Frame background color<input type="color" value={frame.background}
          onChange={event => onChange({ ...frame, background: event.target.value })} /></label>
        <fieldset className="qr-code-style">
          <legend>QR code style</legend>
          <div className="qr-color-controls">
            <label>QR code color<input type="color" value={frame.codeColor ?? '#000000'}
              onChange={event => onChange({ ...frame, codeColor: event.target.value })} /></label>
            <label>QR code background<input type="color" disabled={frame.codeTransparent} value={frame.codeBackground ?? '#ffffff'}
              onChange={event => onChange({ ...frame, codeBackground: event.target.value })} /></label>
          </div>
          <label className="qr-code-toggle">
            <input type="checkbox" checked={frame.codeTransparent ?? false}
              onChange={event => onChange({ ...frame, codeTransparent: event.target.checked })} />
            Transparent QR background
          </label>
          <label>QR margin ({codeMargin} modules)
            <input type="range" min={0} max={8} value={codeMargin}
              onChange={event => onChange({ ...frame, codeMargin: Number(event.target.value) })} />
          </label>
          {(frame.codeTransparent || codeMargin < DEFAULT_CODE_MARGIN) &&
            <p className="qr-muted">For reliable scanning, leave a clear, high-contrast margin at least four QR squares wide.</p>}
          <label>QR pattern<select value={frame.codePattern ?? 'square'}
            onChange={event => onChange({ ...frame, codePattern: event.target.value })}>
            <option value="square">Square</option>
            <option value="rounded">Rounded</option>
            <option value="dots">Dots</option>
          </select></label>
          {!frame.codeTransparent && !hasReadableCodeColors(frame) && <p className="qr-muted" role="status">
            Use a darker code color and a lighter background to improve scanning.
          </p>}
        </fieldset>
        <div className="qr-brand-controls">
          <div className="qr-color-controls">
            <label>Background image<input type="file" accept="image/png,image/jpeg" disabled={importing}
              onChange={event => importImage(event, 'backgroundImage')} /></label>
            {backgroundImage && <button type="button" className="qr-button" disabled={importing}
              onClick={() => { setImageError(''); onChange({ ...frame, backgroundImage: '' }) }}>Remove background image</button>}
          </div>
          {importing && <p role="status">Preparing image…</p>}
          {imageError && <p role="alert">{imageError}</p>}
          {backgroundImage && <div className="qr-color-controls">
            <label>Image fit<select value={frame.backgroundFit ?? 'cover'}
              onChange={event => onChange({ ...frame, backgroundFit: event.target.value })}>
              <option value="cover">Fill frame</option>
              <option value="contain">Fit entire image</option>
            </select></label>
            <label>Darken image ({frame.imageShade ?? 0}%)<input type="range" min={0} max={80} value={frame.imageShade ?? 0}
              onChange={event => onChange({ ...frame, imageShade: Number(event.target.value) })} /></label>
          </div>}
          <div className="qr-color-controls">
            <label>Border color<input type="color" value={frame.borderColor || '#202347'}
              onChange={event => onChange({ ...frame, borderColor: event.target.value })} /></label>
            <button type="button" className="qr-button"
              onClick={() => onChange({ ...frame, borderColor: frame.borderColor ? '' : '#202347' })}>
              {frame.borderColor ? 'Remove border' : 'Add border'}
            </button>
          </div>
        </div>
      </section>
      {children}
    </div>
  </>
}
