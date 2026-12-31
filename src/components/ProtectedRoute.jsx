import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export const ProtectedRoute = ({ children, requireAdminGroup = false }) => {
  const { currentUser, userData, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-on-surface">
        <div className="flex items-center gap-2 text-sm text-on-surface-variant">
          <span className="material-symbols-rounded animate-spin text-xl text-brand">hourglass_empty</span>
          <span>Yükleniyor...</span>
        </div>
      </div>
    )
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  // Admin grubu kontrolü
  if (requireAdminGroup && userData?.group !== 'Admin') {
    return <Navigate to="/" replace />
  }

  // Admin grubu değilse ve onay beklemekteyse
  // if (userData && userData.group !== 'Admin' && !userData.isApproved) {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center bg-surface">
  //       <div className="bg-surface-container p-8 rounded-md3-xl text-center">
  //         <h2 className="text-2xl font-medium text-white mb-4">Hesap Onayı Bekleniyor</h2>
  //         <p className="text-gray-400">Hesabınız henüz onaylanmadı. Lütfen yönetici ile iletişime geçin.</p>
  //       </div>
  //     </div>
  //   )
  // }

  return <>{children}</>
}
