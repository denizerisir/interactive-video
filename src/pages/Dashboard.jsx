import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import VideoPlayer from '../components/VideoPlayer'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { logoutUser } from '../services/auth.service.js'
import { getWelcomeMessage } from '../services/database.service.js'

const Dashboard = ({ toggleTheme, isDark }) => {
  const { userData } = useAuth()
  const navigate = useNavigate()
  const [showVideo, setShowVideo] = useState(false)
  const [showGroupSelection, setShowGroupSelection] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [welcomeMessage, setWelcomeMessage] = useState(null)
  const [dismissPortraitNotice, setDismissPortraitNotice] = useState(false)

  useEffect(() => {
    const loadWelcome = async () => {
      try {
        const msg = await getWelcomeMessage()
        setWelcomeMessage(msg)
      } catch (err) {
        console.error('Welcome message load error:', err)
      }
    }
    loadWelcome()
  }, [])

  useSessionTimeout()

  const handleLogout = useCallback(async () => {
    try {
      await logoutUser()
      navigate('/login')
    } catch (err) {
      console.error('Logout error:', err)
    }
  }, [navigate])

  const handleAdminPanel = useCallback(() => {
    navigate('/admin')
  }, [navigate])

  const handleStartClick = () => {
    if (userData?.group === 'Admin') {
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
    return (
      <div className="min-h-screen bg-canvas text-on-surface flex items-center justify-center font-sans text-sm">
        <div className="flex items-center gap-2 p-4 rounded-lg bg-surface border border-surface-border text-on-surface-variant">
          <span>Oturum yükleniyor...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas text-on-surface flex flex-col font-sans transition-colors">

      {/* Top Navigation */}
      <nav className="fixed top-0 w-full z-40 bg-surface border-b border-surface-border px-4 sm:px-8 py-3 flex justify-between items-center shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center font-bold text-sm">
            IV
          </div>
          <div>
            <h1 className="text-sm font-semibold text-on-surface truncate max-w-[220px] sm:max-w-md">
              {welcomeMessage?.title || 'İnteraktif Video Deneyi'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle border border-surface-border transition"
            title={isDark ? 'Açık Mod' : 'Koyu Mod'}
          >
            <span className="material-symbols-rounded text-lg">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          {/* Admin Panel Link */}
          {userData.group === 'Admin' && (
            <button
              onClick={handleAdminPanel}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-surface border border-surface-border text-on-surface hover:border-brand transition"
            >
              <span className="material-symbols-rounded text-base text-brand">dashboard</span>
              <span className="hidden sm:inline">Yönetim</span>
            </button>
          )}

          {/* User Info */}
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-subtle border border-surface-border text-xs text-on-surface-variant">
            <span className="text-on-surface font-medium">{userData.email?.split('@')[0] || 'Katılımcı'}</span>
            <span className="px-1.5 py-0.5 rounded bg-surface border border-surface-border text-[11px] font-semibold text-brand">
              {userData.group || 'Standart'}
            </span>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-on-surface-variant hover:text-red-500 transition"
            title="Oturumu Kapat"
          >
            <span className="material-symbols-rounded text-base">logout</span>
            <span className="hidden sm:inline">Çıkış</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className={`flex-1 flex items-center justify-center pt-20 pb-10 px-4 sm:px-6 ${showVideo ? 'w-full' : ''}`}>
        {!showVideo && !showGroupSelection ? (
          /* Participant Briefing & Start Screen */
          <div className="w-full max-w-xl bg-surface border border-surface-border rounded-xl shadow-sm p-6 sm:p-8 my-auto">
            <div className="space-y-5">

              <div className="flex items-center justify-between border-b border-surface-border pb-3">
                <span className="text-xs font-medium text-on-surface-variant">
                  Araştırma Oturumu
                </span>
                <span className="px-2 py-0.5 rounded text-xs bg-brand-light text-brand font-medium">
                  Grup: {userData.group || 'Standart'}
                </span>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-on-surface mb-2">
                  Deney Yönergesi
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {welcomeMessage?.subtitle || 'Bu çalışma, görsel kararlarınızın video akışını nasıl yönlendirdiğini incelemektedir.'}
                </p>
              </div>

              {/* Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-surface-subtle border border-surface-border space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                    <span className="material-symbols-rounded text-base text-brand">headphones</span>
                    <span>1. Ses Düzeyi</span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Lütfen sesin duyulur olduğundan emin olun.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-surface-subtle border border-surface-border space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                    <span className="material-symbols-rounded text-base text-brand">touch_app</span>
                    <span>2. Karar Anı</span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Ekranda beliren seçeneklerden birini tercih edin.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-surface-subtle border border-surface-border space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                    <span className="material-symbols-rounded text-base text-brand">assignment</span>
                    <span>3. Değerlendirme</span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Video sonunda kısa soruları yanıtlayın.
                  </p>
                </div>
              </div>

              {userData.choice && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-900 text-xs">
                  Bu deneyi daha önce tamamladınız. Yeniden başlayarak akışı tekrar izleyebilirsiniz.
                </div>
              )}

              {/* Action Button */}
              <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-surface-border">
                <span className="text-xs text-on-surface-variant">
                  Ortalama Süre: ~4-5 Dakika
                </span>

                <button
                  onClick={handleStartClick}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg text-sm font-semibold bg-brand text-white hover:bg-brand-hover shadow-sm flex items-center justify-center gap-2 transition"
                >
                  <span className="material-symbols-rounded text-lg">play_arrow</span>
                  <span>{userData.choice ? 'Deneyi Yeniden Başlat' : 'Deneyi Başlat'}</span>
                </button>
              </div>

            </div>
          </div>
        ) : showGroupSelection ? (
          /* Admin Cohort Selection */
          <div className="w-full max-w-lg bg-surface border border-surface-border rounded-xl shadow-sm p-6 sm:p-7 my-auto">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-on-surface">Test Grubu Seçin</h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Önizleme yapmak istediğiniz video ve anket akışını seçiniz.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => handleGroupSelect('Kontrol')}
                className="p-4 rounded-lg bg-surface-subtle border border-surface-border hover:border-brand text-left transition"
              >
                <div className="font-semibold text-sm text-on-surface mb-1">Kontrol Grubu</div>
                <p className="text-xs text-on-surface-variant">
                  Standart yönlendirme ve doğrusal akış.
                </p>
              </button>

              <button
                onClick={() => handleGroupSelect('Deney')}
                className="p-4 rounded-lg bg-surface-subtle border border-surface-border hover:border-brand text-left transition"
              >
                <div className="font-semibold text-sm text-on-surface mb-1">Deney Grubu</div>
                <p className="text-xs text-on-surface-variant">
                  Karar noktaları ve etkileşimli dallanma akışı.
                </p>
              </button>
            </div>

            <div className="mt-5 pt-3 border-t border-surface-border text-right">
              <button
                onClick={() => setShowGroupSelection(false)}
                className="text-xs font-medium text-on-surface-variant hover:text-on-surface"
              >
                İptal
              </button>
            </div>
          </div>
        ) : (
          /* Video Player Container */
          <div className="w-full max-w-5xl mx-auto">
            <VideoPlayer
              toggleTheme={toggleTheme}
              isDark={isDark}
              selectedGroup={selectedGroup}
              onBack={() => {
                setShowVideo(false)
                setSelectedGroup(null)
              }}
            />
          </div>
        )}
      </main>

      {/* Landscape Hint on Mobile (only during active video, dismissible) */}
      {showVideo && !dismissPortraitNotice && (
        <div className="md:hidden fixed inset-0 bg-canvas/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center portrait:flex landscape:hidden">
          <span className="material-symbols-rounded text-3xl text-brand mb-2">screen_rotation</span>
          <h3 className="text-lg font-bold text-on-surface mb-1">Yatay Ekran Önerilir</h3>
          <p className="text-xs text-on-surface-variant max-w-xs mb-4">
            Videoyu daha rahat izlemek için cihazınızı yatay konuma getirebilirsiniz.
          </p>
          <button
            onClick={() => setDismissPortraitNotice(true)}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-surface border border-surface-border text-on-surface hover:border-brand transition"
          >
            Yine de Devam Et
          </button>
        </div>
      )}
    </div>
  )
}

export default Dashboard
