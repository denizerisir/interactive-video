import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginUser, registerUser } from '../services/auth.service.js'

const LoginPage = ({ toggleTheme, isDark }) => {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userType, setUserType] = useState('Student')
  const [group, setGroup] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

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
    if (!emailRegex.test(email)) {
      setError('Geçerli bir e-posta adresi girin')
      setLoading(false)
      return
    }

    if (!password || password.length < 6) {
      setError('Şifre en az 6 karakter olmalı')
      setLoading(false)
      return
    }

    if (!isLogin && !group.trim()) {
      setError('Lütfen bir grup seçin')
      setLoading(false)
      return
    }

    try {
      if (isLogin) {
        await loginUser(email, password)
        navigate('/')
      } else {
        await registerUser(email, password, userType, group)
        alert('Kayıt başarılı! Yönetici onayı bekleniyor.')
        setIsLogin(true)
        setEmail('')
        setPassword('')
      }
    } catch (err) {
      setError(err.message || 'Bir hata oluştu')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3edf7] flex items-center justify-center p-4">
      <div className="bg-white rounded-md3-xl shadow-lg w-full max-w-md p-10">
        <header className="text-center mb-8">
          <h1 className="text-3xl font-medium text-gray-900 mb-2">İnteraktif Video</h1>
          <p className="text-gray-600">Hoş Geldiniz</p>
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
            <input
              type="email"
              placeholder="E-posta"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
            />
          </div>

          <div>
            <input
              type="password"
              placeholder="Şifre"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
            />
          </div>

          {!isLogin && (
            <>
              <div>
                <select
                  value={userType}
                  onChange={(e) => setUserType(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                >
                  <option value="Student">Öğrenci</option>
                  <option value="Staff">Personel</option>
                  <option value="Admin">Yönetici</option>
                </select>
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Grup (opsiyonel)"
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                />
              </div>
            </>
          )}

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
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
