import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import App from './App'
import { ThemeProvider } from './context/ThemeProvider'
import { ToastProvider } from './context/ToastProvider'
import { AuthProvider } from './auth/AuthProvider'
import './index.css'
import './styles/journal.css'
import './styles/interactions.css'
import './styles/library.css'
import './styles/study.css'
import './styles/desk.css'
import './styles/stationery.css'
import './styles/practice.css'
import './styles/workspace.css'
import './styles/landing.css'
import './styles/journal-demo.css'
import './styles/workbench.css'
import './styles/study-desk.css'
import './styles/learning.css'
import './styles/insights.css'

const router = createBrowserRouter([{
  path: '*',
  element: <ThemeProvider><ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider></ThemeProvider>,
}])

createRoot(document.getElementById('root')!).render(
  <StrictMode><RouterProvider router={router}/></StrictMode>,
)
