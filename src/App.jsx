import { useEffect, useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { AuthProvider } from './contexts/AuthContext'
import AppRoutes from './routes'

function App() {
  const [isDark, setIsDark] = useState(true) // Varsayılan dark mode

  useEffect(() => {
    const html = document.documentElement
    html.classList.add('dark')
  }, [])

  const toggleTheme = () => {
    setIsDark(!isDark)
  }

  useEffect(() => {
    const html = document.documentElement
    if (isDark) {
      html.classList.add('dark')
    } else {
      html.classList.remove('dark')
    }
  }, [isDark])

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes toggleTheme={toggleTheme} isDark={isDark} />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
