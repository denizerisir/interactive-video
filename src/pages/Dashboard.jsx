import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import VideoPlayer from '../components/VideoPlayer'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { logoutUser } from '../services/auth.service.js'

const Dashboard = ({ toggleTheme, isDark }) => {
  const { userData } = useAuth()
  const navigate = useNavigate()
  const [showVideo, setShowVideo] = useState(false)

  useSessionTimeout()

  const handleLogout = useCallback(async () => {
    try {
      await logoutUser()
      navigate('/login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }, [navigate])

  const handleAdminPanel = useCallback(() => {
    navigate('/admin')
  }, [navigate])

  if (!userData) {
    return <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="text-white">Yükleniyor...</div>
    </div>
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface dark:text-white flex flex-col">
      {/* App Bar */}
      <nav className={`fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center ${isDark ? 'bg-black/40' : 'bg-gray-100'
        }`}>
        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-full transition ${isDark
              ? 'bg-primary-dark/30 text-primary-light'
              : 'bg-primary/20 text-primary'
              } hover:bg-opacity-80`}
            title={isDark ? 'Açık Mode' : 'Koyu Mode'}
          >
            <span className="material-symbols-rounded">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <div className="flex items-center gap-2 text-lg font-medium">
            <span className="material-symbols-rounded text-primary dark:text-primary-light">movie_filter</span>
            <span>İnteraktif Deney</span>
          </div>
        </div>
        <div className="flex gap-3">
          {userData.group === 'Admin' && (
            <button
              onClick={handleAdminPanel}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white dark:bg-primary-light dark:text-primary-dark rounded-full hover:bg-opacity-90 transition"
            >
              <span className="material-symbols-rounded text-sm">analytics</span>
              <span>Panel</span>
            </button>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition text-on-surface dark:text-white"
          >
            <span className="material-symbols-rounded text-sm">logout</span>
            <span>Çıkış</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center pt-20 px-4">
        {!showVideo ? (
          <div className="text-center">
            <div className="mb-8">
              <span className="material-symbols-rounded text-6xl text-primary dark:text-primary-light">play_circle</span>
            </div>
            <h1 className="text-3xl font-medium mb-4 text-on-surface dark:text-white">Etkileşimli Video Deneyine Hoş Geldiniz</h1>
            <p className="text-gray-500 dark:text-gray-300 mb-8">
              {userData.choice
                ? 'Bu deneyi daha önce tamamladınız. Tekrar başlatabilirsiniz.'
                : 'Başlamak için butona tıklayın.'}
            </p>
            <button
              onClick={() => setShowVideo(true)}
              className="px-8 py-4 bg-primary dark:bg-primary-light text-white dark:text-primary-dark rounded-full font-medium text-lg hover:bg-opacity-90 transition"
            >
              {userData.choice ? 'Tekrar Başlat' : 'Başla'}
            </button>
          </div>
        ) : (
          <VideoPlayer toggleTheme={toggleTheme} isDark={isDark} />
        )}
      </main>

      {/* Mobile Warning */}
      <div className="md:hidden fixed inset-0 bg-surface z-[999] flex flex-col items-center justify-center p-8 text-center portrait:flex landscape:hidden">
        <span className="material-symbols-rounded text-5xl mb-4">screen_rotation</span>
        <p className="text-lg">Lütfen daha iyi bir deneyim için<br />ekranınızı yatay çevirin.</p>
      </div>
    </div>
  )
}

export default Dashboard
