import { memo, useEffect, useState } from 'react'
import { getSurveyConfig, saveSurveyResponse } from '../services/database.service.js'


const SurveyForm = memo(({ currentStage, videoStages, surveyData, onPageComplete, finalResult, currentUser, userData }) => {
  // Tamamen dinamik anket: panelden yayında olan sorular
  const [customSurvey, setCustomSurvey] = useState(null)
  const [answers, setAnswers] = useState({})
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [surveyLoading, setSurveyLoading] = useState(true)

  // Anketi yükle (yayında olan)
  useEffect(() => {
    const load = async () => {
      setSurveyLoading(true)
      try {
        // Panelden yayında olan anketi getir
        const config = await getSurveyConfig('Tümü')
        if (config?.published && Array.isArray(config.questions) && config.questions.length) {
          setCustomSurvey(config)
          // Cevap state'ini başlat
          const initial = {}
          config.questions.forEach((q, idx) => {
            const id = q.id || `q_${idx + 1}`
            initial[id] = ''
          })
          setAnswers(initial)
        } else {
          setCustomSurvey(null)
        }
      } catch (error) {
        setCustomSurvey(null)
      } finally {
        setSurveyLoading(false)
      }
    }
    load()
  }, [])

  // Önceki cevapları yükle (varsa)
  useEffect(() => {
    if (surveyData && customSurvey) {
      const initial = { ...answers }
      customSurvey.questions.forEach((q, idx) => {
        const id = q.id || `q_${idx + 1}`
        if (surveyData[id]) initial[id] = surveyData[id]
      })
      setAnswers(initial)
    }
    // eslint-disable-next-line
  }, [surveyData, customSurvey])

  // Dinamik doğrulama
  const validate = () => {
    const newErrors = {}
    if (!customSurvey) return false
    customSurvey.questions.forEach((q, idx) => {
      const id = q.id || `q_${idx + 1}`
      if (q.required && !String(answers[id] || '').trim()) {
        newErrors[id] = 'Zorunlu'
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Cevap değişikliği
  const handleChange = (id, value) => {
    setAnswers(prev => ({ ...prev, [id]: value }))
    if (errors[id]) setErrors(prev => ({ ...prev, [id]: null }))
  }

  // Gönder
  const handleSubmit = async () => {
    if (!validate()) return
    if (isSubmitting || isSubmitted) return
    setIsSubmitting(true)
    try {
      if (!currentUser?.uid) {
        alert('Oturum bulunamadı, lütfen tekrar giriş yapın.')
        setIsSubmitting(false)
        return
      }
      const payload = {
        answers,
        surveyVersion: customSurvey?.publishedAt || 'dynamic',
        finalResult: finalResult || null,
      }
      await saveSurveyResponse({
        surveyId: customSurvey?.id || 'current',
        userId: currentUser.uid,
        response: payload,
        userMeta: { email: currentUser.email, type: userData?.type },
      })
      setIsSubmitting(false)
      setIsSubmitted(true)
      onPageComplete?.(payload)
    } catch (error) {
      alert(`Anket kaydedilirken hata: ${error.message}`)
      setIsSubmitting(false)
    }
  }

  // Temizle
  const handleClearForm = () => {
    if (!customSurvey) return
    const cleared = {}
    customSurvey.questions.forEach((q, idx) => {
      const id = q.id || `q_${idx + 1}`
      cleared[id] = ''
    })
    setAnswers(cleared)
    setErrors({})
  }

  // Yükleniyor
  if (surveyLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-surface-container p-8 rounded-md3-xl text-center">
          <h2 className="text-2xl font-medium text-white mb-4">Anket yükleniyor...</h2>
          <p className="text-gray-400">Lütfen bekleyiniz — anket verileri yükleniyor.</p>
        </div>
      </div>
    )
  }

  // Anket yoksa
  if (!customSurvey) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-surface-container p-8 rounded-md3-xl text-center">
          <h2 className="text-2xl font-medium text-white mb-4">Aktif anket bulunamadı</h2>
          <p className="text-gray-400">Panelden bir anket yayına alınmalıdır.</p>
        </div>
      </div>
    )
  }

  // Teşekkür mesajı göster
  if (isSubmitted) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-surface rounded-md3-extra-large shadow-2xl overflow-hidden flex flex-col items-center justify-center min-h-[400px] p-12">
        <span className="material-symbols-rounded text-6xl text-primary mb-4">celebration</span>
        <h1 className="text-3xl font-bold mb-4">Teşekkürler!</h1>
        <p className="text-lg mb-2">Katılımınız için teşekkür ederiz.</p>
        <p className="text-base text-on-surface-variant">Yanıtlarınız başarıyla kaydedildi. Çalışmamıza katkı sağladığınız için minnettarız.</p>
      </div>
    )
  }

  // Dinamik anket formu
  return (
    <div className="w-full max-w-4xl mx-auto bg-surface rounded-md3-extra-large shadow-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-primary to-primary-dark text-on-primary p-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="material-symbols-rounded text-4xl">assignment</span>
          <div>
            <h2 className="text-3xl font-bold">Anket</h2>
            <p className="text-sm text-primary-light mt-1">Yayınlanan dinamik anket</p>
          </div>
        </div>
        {/* Video Analizi Sonucunuz bölümü gizlendi */}
      </div>

      <div className="p-8 bg-surface-container-low">
        <div className="space-y-6">
          {customSurvey.questions.map((q, idx) => {
            const id = q.id || `q_${idx + 1}`
            return (
              <div key={id} className={`bg-surface-container rounded-md3-large p-6 border-2 ${errors[id] ? 'border-error' : 'border-transparent'}`}>
                <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                  <span className="material-symbols-rounded text-xl">help</span>
                  {q.label} {q.required && <span className="text-error">*</span>}
                </label>

                {['text'].includes(q.type) && (
                  <input
                    type="text"
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none"
                    placeholder={q.placeholder || ''}
                  />
                )}

                {['number'].includes(q.type) && (
                  <input
                    type="number"
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none"
                    placeholder={q.placeholder || ''}
                  />
                )}

                {['multitext'].includes(q.type) && (
                  <textarea
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    rows="5"
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none resize-none"
                    placeholder={q.placeholder || ''}
                  />
                )}

                {['select', 'dropdown'].includes(q.type) && (
                  <select
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none"
                  >
                    <option value="">Seçiniz</option>
                    {(q.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}

                {errors[id] && <p className="text-error text-sm mt-2 flex items-center gap-1">
                  <span className="material-symbols-rounded text-base">error</span>
                  {errors[id]}
                </p>}
              </div>
            )
          })}
        </div>

        <div className="flex justify-between items-center mt-8 pt-6 border-t-2 border-outline-variant">
          <button
            onClick={handleClearForm}
            className="text-primary hover:text-primary-dark text-sm font-medium flex items-center gap-1 px-4 py-2 rounded-md3-medium hover:bg-primary/10 transition-colors"
          >
            <span className="material-symbols-rounded text-base">refresh</span>
            Formu Temizle
          </button>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting || isSubmitted}
            className={`px-8 py-3 rounded-md3-full transition-colors font-medium flex items-center gap-2 shadow-md hover:shadow-lg ${isSubmitting
              ? 'bg-outline text-on-surface-variant cursor-not-allowed'
              : 'bg-primary text-on-primary hover:bg-primary-dark'
              }`}
          >
            <span className="material-symbols-rounded">{isSubmitting ? 'hourglass_empty' : 'check_circle'}</span>
            <span>{isSubmitting ? 'Gönderiliyor...' : isSubmitted ? 'Gönderildi' : 'Gönder'}</span>
          </button>
        </div>
      </div>
    </div>
  )
})

SurveyForm.displayName = 'SurveyForm'

export default SurveyForm
