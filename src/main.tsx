import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './app.css'
import { ensureSeed } from './db/seed'

ensureSeed().finally(() =>
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>),
)
