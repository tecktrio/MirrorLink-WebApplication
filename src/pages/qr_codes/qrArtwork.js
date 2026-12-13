import QRCode from 'qrcode'
import { loadFrameImages } from './qrFrameImages'

export const WIDTH = 600
export const HEIGHT = 760
const CODE_SIZE = 400
export const DEFAULT_CODE_MARGIN = 4

export const MAX_FRAME_ELEMENTS = 12
export const MIN_CODE_SIZE = 140
export const MIN_FRAME_SIZE = 200
export const MAX_FRAME_SIZE = 1600

export function frameDimensions(frame) {
  return { width: frame.frameWidth ?? WIDTH, height: frame.frameHeight ?? HEIGHT }
}

export function frameElements(frame) {
  if (Array.isArray(frame.elements)) return frame.elements
  const elements = []
  if (frame.logoImage) {
    elements.push({ type: 'image', source: frame.logoImage, x: 300, y: 50, width: 270, height: 60 })
  }
  for (const [key, y, size, weight] of [['title', 115, 44, 700], ['caption', 637, 29, 500]]) {
    if (frame[key]) {
      const element = {
        type: 'text', text: frame[key], color: frame.ink ?? '#202347', weight,
        x: 300, y, ...frame[`${key}Position`], size: frame[`${key}Size`] ?? size,
      }
      elements.push({ ...element, ...clampPosition(element, element.x, element.y, frame) })
    }
  }
  return elements
}

export function frameImageSources(frame) {
  const sources = frameElements(frame).filter(item => item.type === 'image').map(item => item.source)
  if (frame.backgroundImage) sources.push(frame.backgroundImage)
  return [...new Set(sources)]
}

export function codeElement(frame) {
  const size = frame.codeSize ?? CODE_SIZE
  return { type: 'code', ...frame.codePosition, size, width: size, height: size }
}

export function positionLimits(element, frame) {
  const { width, height } = frameDimensions(frame)
  const minX = element.type === 'text' ? 24 : Math.ceil(element.width / 2)
  const minY = Math.ceil(element.type === 'text' ? element.size * 0.7 : element.height / 2)
  return { minX, maxX: width - minX, minY, maxY: height - minY }
}

export const FRAME_PRESETS = {
  content: { title: 'Scan to explore', caption: 'Open your camera and point it at the code', background: '#f3f5ff', ink: '#202347' },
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

export function clampPosition(element, x, y, frame) {
  const limits = positionLimits(element, frame)
  return {
    x: Math.round(Math.min(limits.maxX, Math.max(limits.minX, x))),
    y: Math.round(Math.min(limits.maxY, Math.max(limits.minY, y))),
  }
}

export function resizeFrame(frame, width, height) {
  const previous = frameDimensions(frame)
  const next = { ...frame, frameWidth: width, frameHeight: height }
  const move = item => clampPosition(
    item, item.x * width / previous.width, item.y * height / previous.height, next,
  )
  const codeSize = Math.min(codeElement(frame).size, width, height)
  return {
    ...next,
    codeSize,
    codePosition: move({ ...codeElement(frame), width: codeSize, height: codeSize }),
    elements: frameElements(frame).map(item => {
      let element = item
      if (item.type === 'image') {
        const scale = Math.min(1, width / item.width, height / item.height)
        element = { ...item, width: Math.max(24, Math.floor(item.width * scale)), height: Math.max(24, Math.floor(item.height * scale)) }
      }
      return { ...element, ...move(element) }
    }),
  }
}

function luminance(color) {
  const channels = color.slice(1).match(/.{2}/g).map(hex => parseInt(hex, 16) / 255)
  const [red, green, blue] = channels.map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function hasReadableCodeColors(frame) {
  const foreground = luminance(frame.codeColor ?? '#000000')
  const background = luminance(frame.codeBackground ?? '#ffffff')
  return (background + 0.05) / (foreground + 0.05) >= 4.5
}

function drawCode(ctx, matrix, x, y, size, frame) {
  const margin = frame.codeMargin ?? DEFAULT_CODE_MARGIN
  const unit = size / (matrix.size + margin * 2)
  const offset = unit * margin
  const pattern = frame.codePattern ?? 'square'
  if (!frame.codeTransparent) {
    ctx.fillStyle = frame.codeBackground ?? '#ffffff'
    ctx.fillRect(x, y, size, size)
  }
  ctx.fillStyle = frame.codeColor ?? '#000000'
  for (let row = 0; row < matrix.size; row += 1) {
    for (let col = 0; col < matrix.size; col += 1) {
      if (!matrix.get(row, col)) continue
      const left = x + offset + col * unit
      const top = y + offset + row * unit
      const isFinder = (row < 7 && (col < 7 || col >= matrix.size - 7)) ||
        (col < 7 && row >= matrix.size - 7)
      if (pattern === 'square' || isFinder || row === 6 || col === 6) {
        const pixelX = Math.round(left)
        const pixelY = Math.round(top)
        ctx.fillRect(pixelX, pixelY, Math.round(left + unit) - pixelX, Math.round(top + unit) - pixelY)
      } else {
        ctx.beginPath()
        if (pattern === 'dots') {
          ctx.arc(left + unit / 2, top + unit / 2, unit * 0.46, 0, Math.PI * 2)
        } else if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(left, top, unit, unit, unit * 0.22)
        } else {
          ctx.rect(left, top, unit, unit)
        }
        ctx.fill()
      }
    }
  }
}

function elementBounds(ctx, element, frameWidth) {
  const { x, y } = element
  if (element.type !== 'text') return element
  ctx.font = `${element.weight} ${element.size}px Arial`
  const availableWidth = 2 * Math.min(x - 18, frameWidth - x - 18)
  const width = Math.min(ctx.measureText(element.text).width, availableWidth)
  return { x, y, width, height: Math.ceil(element.size * 1.35) }
}

export function hitTest(canvas, frame, x, y) {
  const ctx = canvas.getContext('2d')
  const elements = [...frameElements(frame), codeElement(frame)]
  const { width } = frameDimensions(frame)
  for (let index = elements.length - 1; index >= 0; index -= 1) {
    const bounds = elementBounds(ctx, elements[index], width)
    if (bounds.width > 0 && Math.abs(x - bounds.x) <= bounds.width / 2 && Math.abs(y - bounds.y) <= bounds.height / 2) {
      return index === elements.length - 1 ? 'code' : index
    }
  }
  return null
}

function drawImageFit(ctx, image, x, y, width, height, cover = false) {
  const scale = (cover ? Math.max : Math.min)(width / image.width, height / image.height)
  const w = image.width * scale
  const h = image.height * scale
  ctx.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
}

export function drawFrame(canvas, matrix, frame, selected, images = new Map()) {
  const dimensions = frameDimensions(frame)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = frame.background
  ctx.fillRect(0, 0, dimensions.width, dimensions.height)
  const background = images.get(frame.backgroundImage)
  if (background) {
    drawImageFit(ctx, background, 0, 0, dimensions.width, dimensions.height, frame.backgroundFit !== 'contain')
    ctx.fillStyle = `rgba(0, 0, 0, ${(frame.imageShade ?? 0) / 100})`
    ctx.fillRect(0, 0, dimensions.width, dimensions.height)
  }
  if (frame.borderColor) {
    ctx.strokeStyle = frame.borderColor
    ctx.lineWidth = 8
    ctx.strokeRect(12, 12, dimensions.width - 24, dimensions.height - 24)
  }
  const elements = frameElements(frame)
  elements.forEach(element => {
    const { x, y, width, height } = elementBounds(ctx, element, dimensions.width)
    if (element.type === 'image') {
      const image = images.get(element.source)
      if (image) drawImageFit(ctx, image, x - width / 2, y - height / 2, width, height)
    } else if (width > 0) {
      ctx.fillStyle = element.color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(element.text, x, y, width)
    }
  })
  const code = codeElement(frame)
  drawCode(ctx, matrix, code.x - code.size / 2, code.y - code.size / 2, code.size, frame)

  const selection = selected === 'code' ? code : elements[selected]
  if (selection) {
    const { x, y, width, height } = elementBounds(ctx, selection, dimensions.width)
    if (width > 0) {
      ctx.strokeStyle = '#5964ec'
      ctx.lineWidth = 3
      ctx.strokeRect(x - width / 2, y - height / 2, width, height)
    }
  }
}

export function drawPlainCode(canvas, matrix, frame) {
  canvas.width = CODE_SIZE
  canvas.height = CODE_SIZE
  drawCode(canvas.getContext('2d'), matrix, 0, 0, CODE_SIZE, frame)
}

export async function downloadArtwork(matrix, frame, name, framed) {
  const canvas = document.createElement('canvas')
  if (framed) {
    const { width, height } = frameDimensions(frame)
    canvas.width = width
    canvas.height = height
    drawFrame(canvas, matrix, frame, undefined, await loadFrameImages(frameImageSources(frame)))
  } else {
    drawPlainCode(canvas, matrix, frame)
  }
  const link = document.createElement('a')
  const filename = name.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'folder'
  link.download = `${filename}-${framed ? 'qr-frame' : 'qr-code'}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
