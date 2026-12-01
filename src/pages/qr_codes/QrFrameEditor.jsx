import { useEffect, useRef, useState } from 'react'
import { clampPosition, drawFrame, FRAME_ELEMENTS, HEIGHT, hitTest, presetFrame, WIDTH } from './qrArtwork'

export default function QrFrameEditor({ frame, matrix, onChange }) {
  const canvasRef = useRef(null)
  const drag = useRef(null)
  const [selected, setSelected] = useState('code')
  const element = FRAME_ELEMENTS.find(item => item.key === selected)
  const positionKey = `${selected}Position`

  useEffect(() => {
    drawFrame(canvasRef.current, matrix, frame, selected)
  }, [frame, matrix, selected])

  const canvasPoint = event => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  const startDrag = event => {
    if (!event.isPrimary || event.button !== 0) return
    const point = canvasPoint(event)
    const target = hitTest(event.currentTarget, frame, point.x, point.y)
    if (!target) return
    const position = frame[`${target.key}Position`]
    drag.current = { target, offsetX: point.x - position.x, offsetY: point.y - position.y }
    setSelected(target.key)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDrag = event => {
    if (!event.isPrimary || !drag.current) return
    const { target, offsetX, offsetY } = drag.current
    const { x, y } = canvasPoint(event)
    onChange({ ...frame, [`${target.key}Position`]: clampPosition(target, x - offsetX, y - offsetY) })
  }

  const endDrag = event => {
    if (event.isPrimary) drag.current = null
  }

  return <section className="qr-panel qr-frame-editor" aria-labelledby="qr-frame-heading">
    <div>
      <h3 id="qr-frame-heading">QR frame</h3>
      <p className="qr-muted">Drag an element on the preview or use the position sliders.</p>
    </div>
    <div className="qr-presets" aria-label="Frame presets">
      <button type="button" className="qr-button" onClick={() => onChange(presetFrame('content'))}>Content preset</button>
      <button type="button" className="qr-button" onClick={() => onChange(presetFrame('payment'))}>Payment preset</button>
      <button type="button" className="qr-button" onClick={() => onChange(presetFrame('minimal'))}>Plain preset</button>
    </div>
    <canvas ref={canvasRef} className="qr-preview" width={WIDTH} height={HEIGHT}
      role="img" aria-label="Preview of the downloadable QR frame"
      onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={endDrag} />
    <label>Heading<input value={frame.title} maxLength={80} onChange={event => onChange({ ...frame, title: event.target.value })} /></label>
    <label>Caption<input value={frame.caption} maxLength={120} onChange={event => onChange({ ...frame, caption: event.target.value })} /></label>
    <div className="qr-color-controls">
      <label>Background<input type="color" value={frame.background} onChange={event => onChange({ ...frame, background: event.target.value })} /></label>
      <label>Text color<input type="color" value={frame.ink} onChange={event => onChange({ ...frame, ink: event.target.value })} /></label>
    </div>
    <label>Move element<select value={selected} onChange={event => setSelected(event.target.value)}>
      {FRAME_ELEMENTS.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
    </select></label>
    {[['x', 'Horizontal position', element.minX, element.maxX], ['y', 'Vertical position', element.minY, element.maxY]].map(([axis, label, min, max]) =>
      <label key={axis}>{label}<input type="range" min={min} max={max} value={frame[positionKey][axis]}
        onChange={event => onChange({ ...frame, [positionKey]: { ...frame[positionKey], [axis]: Number(event.target.value) } })} /></label>
    )}
  </section>
}
