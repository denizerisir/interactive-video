import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/ProtectedRoute'
import LoginPage from '../pages/LoginPage'

// Route-level code splitting
const Dashboard = lazy(() => import('../pages/Dashboard'))
const AdminPanel = lazy(() => import('../pages/AdminPanel'))
const ThankYou = lazy(() => import('../pages/ThankYou'))

// Theme-aware loading fallback
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-canvas text-on-surface">
    <div className="text-center">
      <span className="material-symbols-rounded animate-spin text-4xl text-brand">hourglass_empty</span>
      <p className="mt-2 text-sm text-on-surface-variant">Yükleniyor...</p>
    </div>
  </div>
)

const AppRoutes = ({ toggleTheme, isDark }) => {
  return (
    <Suspense fallback={<LoadingFallback />}>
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
              <AdminPanel toggleTheme={toggleTheme} isDark={isDark} />
            </ProtectedRoute>
          }
        />
        <Route path="/tesekkur" element={<ThankYou />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default AppRoutes
