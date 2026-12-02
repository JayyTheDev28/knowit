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

const router = createBrowserRouter([{
  path: '*',
  element: <ThemeProvider><ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider></ThemeProvider>,
}])

createRoot(document.getElementById('root')!).render(
  <StrictMode><RouterProvider router={router}/></StrictMode>,
)
