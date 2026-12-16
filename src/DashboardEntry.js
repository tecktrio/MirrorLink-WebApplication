import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ThemeProvider } from './Contexts/ThemeContext'
import UploadProgress from './components/HoldOn/UploadProgress'
import './index.css'
import './responsive.css'
import './console.css'
import './systemTheme.css'

export function mountDashboard(container) {
  createRoot(container).render(<React.StrictMode><ThemeProvider><App /><UploadProgress /></ThemeProvider></React.StrictMode>)
}
