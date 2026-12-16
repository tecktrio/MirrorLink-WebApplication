import { loadPublicQrFolder } from './pages/qr_codes/loadPublicQrFolder'
import './regularTypography.css'


const root = document.getElementById('root')
const qrPath = window.location.pathname.match(/^\/qr\/([^/]+)\/?$/i)

const showStartupError = () => {
  root.setAttribute('role', 'alert')
  root.textContent = 'Could not load this page. Refresh to try again.'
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

  if (!window.mqtt) {
    const script = document.createElement('script')
    script.src = `${process.env.PUBLIC_URL || ''}/mqtt.min.js`
    document.head.append(script)
  }
  import('./DashboardEntry')
    .then(({ mountDashboard }) => mountDashboard(root))
    .catch(showStartupError)
}
