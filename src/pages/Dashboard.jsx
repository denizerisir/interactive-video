import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import VideoPlayer from '../components/VideoPlayer'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { logoutUser } from '../services/auth.service.js'
import { getSurveyConfig, getWelcomeMessage } from '../services/database.service.js'

const Dashboard = ({ toggleTheme, isDark }) => {
  const { userData } = useAuth()
  const navigate = useNavigate()
  const [showVideo, setShowVideo] = useState(false)
  const [showGroupSelection, setShowGroupSelection] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [surveyConfig, setSurveyConfig] = useState(null)
  const [welcomeMessage, setWelcomeMessage] = useState(null)
  useEffect(() => {
    const loadWelcome = async () => {
      try {
        const msg = await getWelcomeMessage()
        setWelcomeMessage(msg)
      } catch { }
    }
    loadWelcome()
  }, [])

  useSessionTimeout()

  useEffect(() => {
    const loadConfig = async () => {
      try {
        // Sorular her zaman Tümü grubundan alınır
        const config = await getSurveyConfig('Tümü')
        setSurveyConfig(config)
      } catch (error) {
        // Error loading survey config
      }
    }
    loadConfig()
  }, [])

  const handleLogout = useCallback(async () => {
    try {
      await logoutUser()
      navigate('/login')
    } catch (error) {
      // Logout error
    }
  }, [navigate])

  const handleAdminPanel = useCallback(() => {
    navigate('/admin')
  }, [navigate])

  const handleStartClick = () => {
    // Admin kullanıcısı için grup seçim ekranını göster
    if (userData.group === 'Admin') {
      setShowGroupSelection(true)
    } else {
      setShowVideo(true)
    }
  }

  const handleGroupSelect = (group) => {
    setSelectedGroup(group)
    setShowGroupSelection(false)
    setShowVideo(true)
  }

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
            <span>{welcomeMessage?.title || 'İnteraktif Video'}</span>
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
      <main className={`flex-1 flex items-center justify-center pt-20 px-4 ${showVideo ? 'flex-col items-center justify-center' : ''}`}>
        {!showVideo && !showGroupSelection ? (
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
              onClick={handleStartClick}
              className="px-8 py-4 bg-primary dark:bg-primary-light text-white dark:text-primary-dark rounded-full font-medium text-lg hover:bg-opacity-90 transition"
            >
              {userData.choice ? 'Tekrar Başlat' : 'Başla'}
            </button>
          </div>
        ) : showGroupSelection ? (
          <div className="text-center max-w-2xl">
            <div className="mb-8">
              <span className="material-symbols-rounded text-6xl text-primary dark:text-primary-light">group_work</span>
            </div>
            <h1 className="text-3xl font-medium mb-4 text-on-surface dark:text-white">Anket Grubu Seçin</h1>
            <p className="text-gray-500 dark:text-gray-300 mb-8">
              Test etmek istediğiniz anket grubunu seçin
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* "Tümü" seçeneğini kaldırıldı */}
              <button
                onClick={() => handleGroupSelect('Kontrol')}
                className="group p-6 bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-200 dark:border-gray-700 hover:border-primary dark:hover:border-primary-light transition-all shadow-lg hover:shadow-xl"
              >
                <div className="flex flex-col items-center gap-3">
                  <span className="material-symbols-rounded text-4xl text-blue-600">science</span>
                  <span className="text-lg font-medium text-on-surface dark:text-white">Kontrol Grubu</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Kontrol grubu anketi</span>
                </div>
              </button>
              <button
                onClick={() => handleGroupSelect('Deney')}
                className="group p-6 bg-white dark:bg-gray-800 rounded-2xl border-2 border-gray-200 dark:border-gray-700 hover:border-primary dark:hover:border-primary-light transition-all shadow-lg hover:shadow-xl"
              >
                <div className="flex flex-col items-center gap-3">
                  <span className="material-symbols-rounded text-4xl text-green-600">biotech</span>
                  <span className="text-lg font-medium text-on-surface dark:text-white">Deney Grubu</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Deney grubu anketi</span>
                </div>
              </button>
            </div>
            <button
              onClick={() => setShowGroupSelection(false)}
              className="mt-6 px-6 py-3 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition"
            >
              İptal
            </button>
          </div>
        ) : (
          <VideoPlayer toggleTheme={toggleTheme} isDark={isDark} selectedGroup={selectedGroup} />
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
