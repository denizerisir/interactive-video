import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { currentUser, userData, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-white text-xl">Yükleniyor...</div>
      </div>
    )
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  if (userData && userData.type !== 'Admin' && !userData.isApproved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="bg-surface-container p-8 rounded-md3-xl text-center">
          <h2 className="text-2xl font-medium text-white mb-4">Hesap Onayı Bekleniyor</h2>
          <p className="text-gray-400">Hesabınız henüz onaylanmadı. Lütfen yönetici ile iletişime geçin.</p>
        </div>
      </div>
    )
  }

  if (requireAdmin && userData?.type !== 'Admin') {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
