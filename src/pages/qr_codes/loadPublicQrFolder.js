import { ADMINISTRATOR_ROOT_URL } from '../../serverRequests/apiUrl'

export async function loadPublicQrFolder(folderId) {
  const response = await fetch(ADMINISTRATOR_ROOT_URL, {
    method: 'POST',
    credentials: 'omit',
    body: new URLSearchParams({ service: 'GetPublicQrFolder', folder_id: folderId }),
  })
  if (response.status === 404) throw new Error('This QR folder is unavailable.')
  if (!response.ok) throw new Error('Could not open this folder.')
  const { data: folder } = await response.json()
  const firstItem = folder.items[0]

  if (firstItem && !firstItem.video && firstItem.url.startsWith('https://')) {
    const preload = document.createElement('link')
    preload.rel = 'preload'
    preload.setAttribute('as', 'image')
    preload.href = firstItem.url
    preload.setAttribute('fetchpriority', 'high')
    document.head.append(preload)
  }
  return folder
}
