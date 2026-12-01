import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import './responsive.css'

export function mountDashboard(container) {
  createRoot(container).render(<React.StrictMode><App /></React.StrictMode>)
}
