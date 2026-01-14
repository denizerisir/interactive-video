import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/ProtectedRoute'

import Dashboard from '../pages/Dashboard'
import LoginPage from '../pages/LoginPage'
import ThankYou from '../pages/ThankYou'

// Lazy load AdminPanel for code splitting
const AdminPanel = lazy(() => import('../pages/AdminPanel'))

// Fallback component while loading
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <span className="material-symbols-rounded animate-spin text-4xl text-primary-light">hourglass_empty</span>
      <p className="mt-2 text-gray-500">Yükleniyor...</p>
    </div>
  </div>
)

const AppRoutes = ({ toggleTheme, isDark }) => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage toggleTheme={toggleTheme} isDark={isDark} />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard toggleTheme={toggleTheme} isDark={isDark} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdminGroup>
            <Suspense fallback={<LoadingFallback />}>
              <AdminPanel toggleTheme={toggleTheme} isDark={isDark} />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route path="/tesekkur" element={<ThankYou />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
