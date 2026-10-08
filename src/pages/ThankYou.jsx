import { useNavigate } from 'react-router-dom'
import { logoutUser } from '../services/auth.service.js'

const ThankYou = () => {
  const navigate = useNavigate()

  const handleFinish = async () => {
    try {
      await logoutUser()
      navigate('/login')
    } catch {
      navigate('/login')
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-on-surface flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-surface border border-surface-border rounded-xl shadow-sm p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-brand text-white mx-auto flex items-center justify-center shadow-xs">
          <span className="material-symbols-rounded text-2xl">check</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-on-surface mb-2">
            Teşekkür Ederiz
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Seçimleriniz ve değerlendirme yanıtlarınız başarıyla kaydedilmiştir. Katkınız için teşekkür ederiz.
          </p>
        </div>

        <div className="pt-2">
          <button
            onClick={handleFinish}
            className="w-full py-2.5 px-4 rounded-lg bg-brand text-white hover:bg-brand-hover text-sm font-semibold transition shadow-xs"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    </div>
  )
}

export default ThankYou
