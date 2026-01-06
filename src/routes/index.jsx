import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '../components/ProtectedRoute'
import AdminPanel from '../pages/AdminPanel'
import Dashboard from '../pages/Dashboard'
import LoginPage from '../pages/LoginPage'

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
          <ProtectedRoute requireAdmin>
            <AdminPanel toggleTheme={toggleTheme} isDark={isDark} />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
