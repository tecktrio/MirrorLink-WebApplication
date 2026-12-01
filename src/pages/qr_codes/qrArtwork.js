import QRCode from 'qrcode'

export const WIDTH = 600
export const HEIGHT = 760
const CODE_SIZE = 400
const QUIET_ZONE = 4

export const FRAME_ELEMENTS = [
  { key: 'title', label: 'Heading', minX: 40, maxX: 560, minY: 36, maxY: 724, height: 60, font: '700 44px Arial' },
  { key: 'caption', label: 'Caption', minX: 40, maxX: 560, minY: 36, maxY: 724, height: 44, font: '500 29px Arial' },
  { key: 'code', label: 'QR code', minX: 200, maxX: 400, minY: 200, maxY: 560, height: CODE_SIZE },
]

export const FRAME_PRESETS = {
  content: { title: 'Scan to explore', caption: 'Open your camera and point it at the code', background: '#f3f5ff', ink: '#202347' },
  payment: { title: 'Scan to pay', caption: 'Choose your payment service after scanning', background: '#e9f8ef', ink: '#123c2a' },
  minimal: { title: '', caption: '', background: '#ffffff', ink: '#171717' },
}

export function presetFrame(preset) {
  return {
    ...FRAME_PRESETS[preset],
    titlePosition: { x: 300, y: 115 },
    codePosition: { x: 300, y: 374 },
    captionPosition: { x: 300, y: 637 },
  }
}

export function createMatrix(url) {
  return QRCode.create(url, { errorCorrectionLevel: 'M' }).modules
}

export function clampPosition(element, x, y) {
  return {
    x: Math.round(Math.min(element.maxX, Math.max(element.minX, x))),
    y: Math.round(Math.min(element.maxY, Math.max(element.minY, y))),
  }
}

function drawCode(ctx, matrix, x, y, size) {
  const unit = Math.floor(size / (matrix.size + QUIET_ZONE * 2))
  const offset = Math.floor((size - unit * matrix.size) / 2)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = '#000000'
  for (let row = 0; row < matrix.size; row += 1) {
    for (let col = 0; col < matrix.size; col += 1) {
      if (matrix.get(row, col)) ctx.fillRect(x + offset + col * unit, y + offset + row * unit, unit, unit)
    }
  }
}

function elementBounds(ctx, frame, element) {
  const { x, y } = frame[`${element.key}Position`]
  if (element.key === 'code') return { x, y, width: CODE_SIZE, height: CODE_SIZE }
  ctx.font = element.font
  const availableWidth = 2 * Math.min(x - 18, WIDTH - x - 18)
  const width = Math.min(ctx.measureText(frame[element.key]).width, availableWidth)
  return { x, y, width, height: element.height }
}

export function hitTest(canvas, frame, x, y) {
  const ctx = canvas.getContext('2d')
  return [...FRAME_ELEMENTS].reverse().find(element => {
    const bounds = elementBounds(ctx, frame, element)
    return bounds.width > 0 && Math.abs(x - bounds.x) <= bounds.width / 2 && Math.abs(y - bounds.y) <= bounds.height / 2
  })
}

export function drawFrame(canvas, matrix, frame, selected) {
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = frame.background
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  for (const element of FRAME_ELEMENTS) {
    const { x, y, width, height } = elementBounds(ctx, frame, element)
    if (element.key === 'code') {
      drawCode(ctx, matrix, x - CODE_SIZE / 2, y - CODE_SIZE / 2, CODE_SIZE)
    } else if (frame[element.key]) {
      ctx.fillStyle = frame.ink
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(frame[element.key], x, y, width)
    }
    if (selected === element.key && width > 0) {
      ctx.strokeStyle = '#5964ec'
      ctx.lineWidth = 3
      ctx.strokeRect(x - width / 2 - 3, y - height / 2 - 3, width + 6, height + 6)
    }
  }
}

export function drawPlainCode(canvas, matrix) {
  canvas.width = CODE_SIZE
  canvas.height = CODE_SIZE
  drawCode(canvas.getContext('2d'), matrix, 0, 0, CODE_SIZE)
}

export function downloadArtwork(matrix, frame, name) {
  const canvas = document.createElement('canvas')
  if (frame) {
    canvas.width = WIDTH
    canvas.height = HEIGHT
    drawFrame(canvas, matrix, frame)
  } else {
    drawPlainCode(canvas, matrix)
  }
  const link = document.createElement('a')
  const filename = name.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'folder'
  link.download = `${filename}-${frame ? 'qr-frame' : 'qr-code'}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
