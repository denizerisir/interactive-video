import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { loginUser, registerUser } from '../services/auth.service.js'
import { getWelcomeMessage } from '../services/database.service.js'
import { generateParticipantEmail } from '../utils/demographics.js'
import { sanitizeHtml } from '../utils/sanitizeHtml.js'

const LoginPage = ({ toggleTheme, isDark }) => {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [age, setAge] = useState('')
  const [education, setEducation] = useState('')
  const [income, setIncome] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [welcomeMessage, setWelcomeMessage] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()
  const sessionExpired = Boolean(location.state?.sessionExpired)

  useEffect(() => {
    const loadWelcomeMessage = async () => {
      try {
        const message = await getWelcomeMessage()
        setWelcomeMessage(message)
        if (message?.title) {
          document.title = message.title
        } else {
          document.title = 'İnteraktif Video Araştırması'
        }
      } catch {
        document.title = 'İnteraktif Video Araştırması'
      }
    }
    loadWelcomeMessage()
  }, [])

  const generateEmailFromName = (name, educationLevel, incomeLevel) => {
    return generateParticipantEmail(name, educationLevel, incomeLevel)
  }

  const handleFullNameChange = (e) => {
    setFullName(e.target.value)
    if (!email || email.startsWith('ab_') || email.startsWith('c1_')) {
      setEmail(generateEmailFromName(e.target.value, education, income))
    }
  }

  const handleEducationChange = (e) => {
    setEducation(e.target.value)
    if (!email || email.startsWith('ab_') || email.startsWith('c1_')) {
      setEmail(generateEmailFromName(fullName, e.target.value, income))
    }
  }

  const handleIncomeChange = (e) => {
    setIncome(e.target.value)
    if (!email || email.startsWith('ab_') || email.startsWith('c1_')) {
      setEmail(generateEmailFromName(fullName, education, e.target.value))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')
    setLoading(true)

    const resolvedPassword = isLogin ? password : (password || 'test1234')
    const resolvedEmail = isLogin
      ? email.trim()
      : (email.trim() || generateEmailFromName(fullName, education, income))

    if (!resolvedEmail) {
      setError('Lütfen e-posta adresinizi girin.')
      setLoading(false)
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(resolvedEmail)) {
      setError('Geçerli bir e-posta adresi girin.')
      setLoading(false)
      return
    }

    if (isLogin && (!resolvedPassword || resolvedPassword.length < 6)) {
      setError('Şifre en az 6 karakter olmalıdır.')
      setLoading(false)
      return
    }

    if (!isLogin) {
      if (!fullName.trim()) {
        setError('Ad Soyad alanı zorunludur.')
        setLoading(false)
        return
      }
      const parsedAge = parseInt(age, 10)
      if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 150) {
        setError('Lütfen geçerli bir yaş girin.')
        setLoading(false)
        return
      }
      if (!education) {
        setError('Lütfen eğitim durumunuzu seçin.')
        setLoading(false)
        return
      }
      if (!income) {
        setError('Lütfen gelir durumunuzu seçin.')
        setLoading(false)
        return
      }
    }

    try {
      if (isLogin) {
        await loginUser(resolvedEmail, resolvedPassword)
        navigate('/', { replace: true })
      } else {
        await registerUser(resolvedEmail, resolvedPassword, fullName.trim(), parseInt(age, 10), education, income)
        setSuccessMessage('Kayıt başarılı! Şimdi giriş yapabilirsiniz.')
        setIsLogin(true)
        setEmail(resolvedEmail)
        setPassword('')
        setFullName('')
        setAge('')
        setEducation('')
        setIncome('')
      }
    } catch (err) {
      setError(err.message || 'Giriş yapılamadı. Bilgilerinizi kontrol ediniz.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-on-surface flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-sans">
      {/* Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between pb-4 border-b border-surface-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center font-bold text-sm">
            IV
          </div>
          <div>
            <h1 className="text-base font-semibold text-on-surface leading-tight">
              {welcomeMessage?.title || 'İnteraktif Video Araştırma Çalışması'}
            </h1>
          </div>
        </div>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface border border-surface-border transition text-xs font-medium flex items-center gap-1.5"
          title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
        >
          <span className="material-symbols-rounded text-lg">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
          <span className="hidden sm:inline">{isDark ? 'Açık' : 'Koyu'}</span>
        </button>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl w-full mx-auto my-auto py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Info Panel */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-on-surface">
              {welcomeMessage?.title || 'İnteraktif Video Araştırması'}
            </h2>

            <p className="text-base text-on-surface-variant leading-relaxed max-w-xl">
              {welcomeMessage?.subtitle || 'Görsel karar noktalarının ve farklı video dallanmalarının izleyici deneyimi üzerindeki etkilerini inceleyen araştırma oturumu.'}
            </p>

            {welcomeMessage?.description && (
              <div
                className="p-4 rounded-lg bg-surface border border-surface-border text-sm text-on-surface-variant leading-relaxed"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(welcomeMessage.description) }}
              />
            )}

            <div className="pt-2 grid grid-cols-3 gap-3 max-w-lg text-xs text-on-surface-variant">
              <div className="p-3 rounded-lg bg-surface border border-surface-border">
                <span className="block font-medium text-on-surface">Akış Tipi</span>
                <span>Çok Kanallı Video</span>
              </div>
              <div className="p-3 rounded-lg bg-surface border border-surface-border">
                <span className="block font-medium text-on-surface">Aşama</span>
                <span>Video + Değerlendirme</span>
              </div>
              <div className="p-3 rounded-lg bg-surface border border-surface-border">
                <span className="block font-medium text-on-surface">Veri</span>
                <span>Anonim Kayıt</span>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-5">
            <div className="w-full bg-surface border border-surface-border rounded-xl shadow-sm p-6 sm:p-7">
              
              {sessionExpired && !error && !successMessage && (
                <div className="mb-4 p-2.5 text-xs rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                  Oturumunuz 15 dakika hareketsiz kaldığı için güvenlik nedeniyle sonlandırıldı. Lütfen tekrar giriş yapın.
                </div>
              )}

              {successMessage && (
                <div className="mb-4 p-2.5 text-xs rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                  {successMessage}
                </div>
              )}

              {/* Tab Selector */}
              <div className="flex border-b border-surface-border mb-5">
                <button
                  type="button"
                  onClick={() => { setIsLogin(true); setError(''); }}
                  className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition ${
                    isLogin
                      ? 'border-brand text-brand'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  onClick={() => { setIsLogin(false); setError(''); setSuccessMessage(''); }}
                  className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition ${
                    !isLogin
                      ? 'border-brand text-brand'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Yeni Kayıt
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    {isLogin ? 'E-posta Adresi' : 'E-posta (Otomatik Oluşturulur)'}
                  </label>
                  <input
                    type="email"
                    placeholder="ornek@videodeney.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required={isLogin}
                    disabled={!isLogin}
                    className={`w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition ${
                      isLogin ? '' : 'bg-surface-subtle opacity-75'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    {isLogin ? 'Şifre' : 'Şifre (Varsayılan: test1234)'}
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={isLogin}
                    className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                  />
                </div>

                {!isLogin && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-on-surface-variant mb-1">Ad Soyad *</label>
                        <input
                          type="text"
                          placeholder="Ad Soyad"
                          value={fullName}
                          onChange={handleFullNameChange}
                          required
                          className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-on-surface-variant mb-1">Yaş *</label>
                        <input
                          type="number"
                          placeholder="25"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          min="1"
                          max="120"
                          required
                          className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-on-surface-variant mb-1">Eğitim *</label>
                        <select
                          value={education}
                          onChange={handleEducationChange}
                          required
                          className="w-full px-2.5 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                        >
                          <option value="" disabled>Seçiniz</option>
                          <option value="İlkokul">İlkokul</option>
                          <option value="Ortaokul">Ortaokul</option>
                          <option value="Lise">Lise</option>
                          <option value="Ön Lisans">Ön Lisans</option>
                          <option value="Lisans">Lisans</option>
                          <option value="Yüksek Lisans">Yüksek Lisans</option>
                          <option value="Doktora">Doktora</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-on-surface-variant mb-1">Gelir *</label>
                        <select
                          value={income}
                          onChange={handleIncomeChange}
                          required
                          className="w-full px-2.5 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                        >
                          <option value="" disabled>Seçiniz</option>
                          <option value="0-30000">0 - 30.000 ₺</option>
                          <option value="30000-60000">30.000 - 60.000 ₺</option>
                          <option value="60000-90000">60.000 - 90.000 ₺</option>
                          <option value="90000+">90.000 ₺+</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {error && (
                  <div className="p-2.5 text-xs rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-brand text-white hover:bg-brand-hover disabled:opacity-50 transition shadow-sm"
                >
                  {loading ? 'Lütfen bekleyin...' : isLogin ? 'Giriş Yap ve Başla' : 'Kayıt Ol ve Başla'}
                </button>
              </form>

              {isLogin && (
                <div className="mt-4 pt-3 border-t border-surface-border text-center">
                  <span className="text-xs text-on-surface-variant">
                    Hesabınız yok mu?{' '}
                    <button
                      type="button"
                      onClick={() => setIsLogin(false)}
                      className="font-semibold text-brand hover:underline"
                    >
                      Kayıt Olun
                    </button>
                  </span>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto pt-4 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between text-xs text-on-surface-variant gap-2">
        <span>İnteraktif Video Araştırma Çalışması</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </div>
  )
}

export default LoginPage
