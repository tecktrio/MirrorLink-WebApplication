const VIDEO_FORMATS = new Set(['mp4', 'mov', 'webm', 'm4v', 'avi', 'mkv', 'ogg', 'ogv'])
const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|avi|mkv|ogg|ogv)(\?|$)/i

export function isVideoMedia(item) {
  if (!item) return false
  const fmt = String(item.content_format || '').toLowerCase().trim()
  if (VIDEO_FORMATS.has(fmt) || fmt.includes('video')) {
    return true
  }
  return VIDEO_EXT_RE.test(String(item.content_url || ''))
}

export function getMediaThumbnailUrl(item) {
  if (!item) return ''
  return item.thumbnail_url || item.preview_url || item.content_url || ''
}
