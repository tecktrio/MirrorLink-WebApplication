function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read the image. Choose a valid PNG or JPEG.'))
    image.src = source
  })
}

export async function readFrameImage(file, logo) {
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error('Choose a PNG or JPEG under 20 MB.')
  }
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const scale = Math.min(1, (logo ? 480 : 1200) / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const type = logo && file.type === 'image/png' ? 'image/png' : 'image/jpeg'
    const source = canvas.toDataURL(type, 0.85)
    if (source.length > 1_398_120) throw new Error('Choose a smaller image. Saved images must be under 1 MB.')
    return source
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function loadFrameImages(sources) {
  const entries = await Promise.all(sources.map(async source => [source, await loadImage(source)]))
  return new Map(entries)
}
