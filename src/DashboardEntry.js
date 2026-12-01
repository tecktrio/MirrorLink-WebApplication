import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import RequestLoadingIndicator from './components/HoldOn/RequestLoadingIndicator'
import './index.css'
import './responsive.css'

export function mountDashboard(container) {
  createRoot(container).render(<React.StrictMode><App /><RequestLoadingIndicator /></React.StrictMode>)
}
