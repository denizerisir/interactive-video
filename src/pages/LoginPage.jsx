import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginUser, registerUser } from '../services/auth.service.js'
import { getWelcomeMessage } from '../services/database.service.js'

const LoginPage = ({ toggleTheme, isDark }) => {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [age, setAge] = useState('')
  const [education, setEducation] = useState('')
  const [income, setIncome] = useState('')
  const [group, setGroup] = useState('Kontrol')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [welcomeMessage, setWelcomeMessage] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const loadWelcomeMessage = async () => {
      try {
        const message = await getWelcomeMessage()
        setWelcomeMessage(message)
        if (message?.title) {
          document.title = message.title
        } else {
          document.title = 'İnteraktif Video'
        }
      } catch (error) {
        document.title = 'İnteraktif Video'
      }
    }
    loadWelcomeMessage()
  }, [])

  // Ad/Soyaddan otomatik email oluştur
  const determineCategoryFromEducationIncome = (educationLevel, incomeLevel) => {
    const highEducation = ['Lisans', 'Yüksek Lisans', 'Doktora'].includes(educationLevel)
    const highIncome = ['60000-90000', '90000+'].includes(incomeLevel)

    return (highEducation && highIncome) ? 'AB' : 'C1'
  }

  const generateEmailFromName = (name, educationLevel, incomeLevel) => {
    if (!name) return ''
    const nameParts = name.toLowerCase().replace(/\s+/g, '')
    const category = determineCategoryFromEducationIncome(educationLevel, incomeLevel)
    const categoryPrefix = category === 'AB' ? 'ab' : 'c1'
    return `${categoryPrefix}_${nameParts}@videodeney.com`
  }

  const handleFullNameChange = (e) => {
    setFullName(e.target.value)
    // E-posta boş veya otomatik oluşturulmuşsa güncelle
    if (!email || email.startsWith('ab_') || email.startsWith('c1_')) {
      setEmail(generateEmailFromName(e.target.value, education, income))
    }
  }

  const handleEducationChange = (e) => {
    setEducation(e.target.value)
    // E-posta otomatik güncelle
    if (!email || email.startsWith('ab_') || email.startsWith('c1_')) {
      setEmail(generateEmailFromName(fullName, e.target.value, income))
    }
  }

  const handleIncomeChange = (e) => {
    setIncome(e.target.value)
    // E-posta otomatik güncelle
    if (!email || email.startsWith('ab_') || email.startsWith('c1_')) {
      setEmail(generateEmailFromName(fullName, education, e.target.value))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Validation
    if (!email.trim()) {
      setError('E-posta adresinizi girin')
      setLoading(false)
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (email.trim() && !emailRegex.test(email)) {
      setError('Geçerli bir e-posta adresi girin')
      setLoading(false)
      return
    }

    // Şifre kontrolü - Giriş yaparken zorunlu, kayıt yaparken boşsa test1234 olur
    if (isLogin && (!password || password.length < 6)) {
      setError('Şifre en az 6 karakter olmalı')
      setLoading(false)
      return
    }

    if (!isLogin && !password) {
      // Kayıt yaparken şifre boşsa test1234 kullan
      setPassword('test1234')
    }

    if (!isLogin) {
      if (!fullName.trim()) {
        setError('Ad Soyad zorunludur')
        setLoading(false)
        return
      }
      if (!age || age < 1 || age > 150) {
        setError('Geçerli bir yaş girin')
        setLoading(false)
        return
      }
      if (!education) {
        setError('Lütfen eğitim durumu seçin')
        setLoading(false)
        return
      }
      if (!income) {
        setError('Lütfen gelir durumu seçin')
        setLoading(false)
        return
      }
    }

    try {
      if (isLogin) {
        await loginUser(email, password)
        navigate('/')
        window.location.reload()
      } else {
        // E-posta boşsa otomatik oluştur
        const finalEmail = email.trim() ? email : generateEmailFromName(fullName, education, income)
        // Şifre boşsa test1234 kullan
        const finalPassword = password || 'test1234'
        await registerUser(finalEmail, finalPassword, fullName, parseInt(age), education, income)
        alert('Kayıt başarılı!')
        setIsLogin(true)
        setEmail('')
        setPassword('')
        setFullName('')
        setAge('')
        setEducation('')
        setIncome('')
        setGroup('')
      }
    } catch (err) {
      setError(err.message || 'Bir hata oluştu')
    } finally {
      setLoading(false)
    }
  }

  return (



    <div className="min-h-screen bg-[#f3edf7] flex flex-col items-center justify-center p-4">
      {/* Açıklama kutusu başlık ve alt başlık altında, kart üstünde */}
      {welcomeMessage?.description && (
        <div className="text-center mb-6 p-4 bg-white-50 rounded-lg w-full max-w-4xl mx-auto">
          <div
            className="text-sm text-gray-600 prose prose-lg max-w-none"
            dangerouslySetInnerHTML={{ __html: welcomeMessage.description }}
          />
        </div>
      )}
      <div className="bg-white rounded-md3-xl shadow-lg w-full max-w-md p-10">
        <header className="text-center mb-8">
          <h1 className="text-3xl font-medium text-gray-900 mb-2">{welcomeMessage?.title || 'İnteraktif Video'}</h1>
          <p className="text-gray-600">{welcomeMessage?.subtitle || 'Hoş Geldiniz'}</p>
        </header>

        <div className="flex bg-gray-200 rounded-2xl p-1 mb-8">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2.5 rounded-xl font-medium transition-all ${isLogin
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-700 hover:text-gray-900'
              }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2.5 rounded-xl font-medium transition-all ${!isLogin
              ? 'bg-primary text-white shadow-md'
              : 'text-gray-700 hover:text-gray-900'
              }`}
          >
            Kayıt Ol
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 disabled">E-posta</label>
            <input
              type="email"
              placeholder="E-posta"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required={isLogin}
              disabled={!isLogin}
              className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition ${isLogin ? '' : 'bg-gray-100 cursor-not-allowed'}`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{isLogin ? 'Şifre *' : 'Şifre'}</label>
            <input
              type="password"
              placeholder="Şifreniz"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={isLogin}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
            />
          </div>


          {!isLogin && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ad Soyad *</label>
                <input
                  type="text"
                  placeholder="Ad Soyad"
                  value={fullName}
                  onChange={handleFullNameChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Yaş *</label>
                <input
                  type="number"
                  placeholder="Yaş"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  min="1"
                  max="150"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Eğitim Durumu *</label>
                <select
                  value={education}
                  onChange={handleEducationChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Gelir Durumu *</label>
                <select
                  value={income}
                  onChange={handleIncomeChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                >
                  <option value="" disabled>Seçiniz</option>
                  <option value="0-30000">0-30000</option>
                  <option value="30000-60000">30000-60000</option>
                  <option value="60000-90000">60000-90000</option>
                  <option value="90000+">90000-üzeri</option>
                </select>
              </div>
            </>
          )}

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-dark text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Lütfen bekleyin...' : isLogin ? 'Giriş Yap' : 'Kayıt Ol'}
          </button>
        </form>
      </div>

    </div>
  )
}

export default LoginPage
