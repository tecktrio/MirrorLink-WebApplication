import { loadPublicQrFolder } from './pages/qr_codes/loadPublicQrFolder'
import './components/HoldOn/HoldOn.css'

const root = document.getElementById('root')
const qrPath = window.location.pathname.match(/^\/qr\/([^/]+)\/?$/i)

const loading = document.createElement('p')
loading.setAttribute('role', 'status')
loading.className = 'hold-on'
loading.setAttribute('aria-label', 'Loading')
root.append(loading)

const showStartupError = () => {
  loading.setAttribute('role', 'alert')
  loading.removeAttribute('aria-label')
  loading.textContent = 'Could not load this page. Refresh to try again.'
}

if (qrPath) {
  const folderId = qrPath[1]
  // Wrap the request immediately so a fast failure can wait for the viewer to load.
  const initialResult = loadPublicQrFolder(folderId).then(folder => ({ folder }), error => ({ error }))
  import('./pages/qr_codes/PublicQrFolder')
    .then(({ mountPublicQrFolder }) => mountPublicQrFolder(root, folderId, initialResult))
    .catch(showStartupError)
} else {
  const assets = document.getElementById('dashboard-assets')
  if (assets) document.head.append(assets.content.cloneNode(true))

  const mqtt = window.mqtt ? Promise.resolve() : new Promise(resolve => {
    const script = document.createElement('script')
    script.src = `${process.env.PUBLIC_URL || ''}/mqtt.min.js`
    script.onload = resolve
    script.onerror = resolve
    document.head.append(script)
  })
  Promise.all([import('./DashboardEntry'), mqtt])
    .then(([{ mountDashboard }]) => mountDashboard(root))
    .catch(showStartupError)
}
