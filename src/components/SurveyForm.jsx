import { memo, useEffect, useState } from 'react'
import { getSurveyConfig, saveSurveyResponse } from '../services/database.service.js'
import { triggerHaptic } from '../utils/haptics.js'

const buildInitialAnswers = (questions = [], existingData = null) => {
  const initial = {}
  questions.forEach((q, idx) => {
    const id = q.id || `q_${idx + 1}`
    initial[id] = existingData && existingData[id] !== undefined ? existingData[id] : ''
  })
  return initial
}

const SurveyForm = memo(({
  surveyData,
  onPageComplete,
  finalResult,
  currentUser,
  userData,
  initialConfig = null,
  onSurveyStageCountChange,
}) => {
  const [customSurvey, setCustomSurvey] = useState(null)
  const [answers, setAnswers] = useState({})
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [surveyLoading, setSurveyLoading] = useState(true)
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const [savedOffline, setSavedOffline] = useState(false)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    let active = true
    const applyConfig = (config) => {
      const hasQuestions = Array.isArray(config?.questions) && config.questions.length > 0
      const isPublished = config?.questionsPublished !== undefined ? config.questionsPublished : config?.published
      if (isPublished && hasQuestions) {
        setCustomSurvey(config)
        setAnswers(buildInitialAnswers(config.questions, surveyData))
        onSurveyStageCountChange?.(1)
      } else {
        setCustomSurvey(null)
      }
      setSurveyLoading(false)
    }

    if (Array.isArray(initialConfig?.questions) && initialConfig.questions.length > 0) {
      applyConfig(initialConfig)
      return () => {
        active = false
      }
    }

    const load = async () => {
      setSurveyLoading(true)
      try {
        const config = await getSurveyConfig('Tümü')
        if (active) applyConfig(config)
      } catch {
        if (active) {
          setCustomSurvey(null)
          setSurveyLoading(false)
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [initialConfig, surveyData, onSurveyStageCountChange])

  const validate = () => {
    const newErrors = {}
    if (!customSurvey) return false
    customSurvey.questions.forEach((q, idx) => {
      const id = q.id || `q_${idx + 1}`
      if (q.required && !String(answers[id] || '').trim()) {
        newErrors[id] = 'Zorunlu alan'
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (id, value) => {
    triggerHaptic(15)
    setAnswers(prev => ({ ...prev, [id]: value }))
    if (errors[id]) setErrors(prev => ({ ...prev, [id]: null }))
  }

  const handleSubmit = async () => {
    setSubmitError('')
    if (!validate()) {
      triggerHaptic([30, 50, 30])
      return
    }
    if (isSubmitting || isSubmitted) return
    setIsSubmitting(true)
    triggerHaptic(25)
    try {
      if (!currentUser?.uid) {
        setSubmitError('Oturum bulunamadı, lütfen tekrar giriş yapın.')
        setIsSubmitting(false)
        return
      }
      const payload = {
        answers,
        surveyVersion: customSurvey?.publishedAt || 'dynamic',
        finalResult: finalResult || null,
      }
      const saveResult = await saveSurveyResponse({
        surveyId: customSurvey?.id || 'current',
        userId: currentUser.uid,
        response: payload,
        userMeta: { email: currentUser.email, type: userData?.type },
      })

      if (saveResult?.offline) {
        setSavedOffline(true)
      }

      setIsSubmitting(false)
      setIsSubmitted(true)
      onPageComplete?.(payload)
    } catch (error) {
      setSubmitError(`Anket kaydedilirken hata: ${error.message}`)
      setIsSubmitting(false)
    }
  }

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

  if (surveyLoading) {
    return (
      <div className="w-full max-w-xl mx-auto p-8 text-center bg-surface border border-surface-border rounded-xl shadow-sm my-6 font-sans">
        <span className="text-xs text-on-surface-variant">Anket formu yükleniyor...</span>
      </div>
    )
  }

  if (!customSurvey) {
    return (
      <div className="w-full max-w-xl mx-auto p-8 text-center bg-surface border border-surface-border rounded-xl shadow-sm my-6 font-sans">
        <h2 className="text-xl font-bold text-on-surface mb-1">Değerlendirme Formu Bulunmuyor</h2>
        <p className="text-xs text-on-surface-variant">Bu video için tanımlanmış soru bulunmamaktadır.</p>
      </div>
    )
  }

  if (isSubmitted) {
    return (
      <div className="w-full max-w-lg mx-auto bg-surface border border-surface-border rounded-xl shadow-sm p-8 text-center my-6 font-sans">
        <div className="w-12 h-12 rounded-full bg-brand text-white mx-auto flex items-center justify-center mb-3">
          <span className="material-symbols-rounded text-2xl">check</span>
        </div>
        <h1 className="text-2xl font-bold text-on-surface mb-2">
          {savedOffline ? 'Yanıtlarınız Çevrimdışı Kaydedildi' : 'Yanıtlarınız Kaydedildi'}
        </h1>
        <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
          {savedOffline 
            ? 'İnternet bağlantınız koptuğu için yanıtlarınız güvenle cihazınızda depolandı. Bağlantı sağlandığında sunucuya otomatik olarak aktarılacaktır.'
            : 'Değerlendirmeniz ve video oturumu verileriniz başarıyla işlenmiştir.'
          }
        </p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto bg-surface border border-surface-border rounded-xl shadow-sm overflow-hidden my-4 font-sans">
      {/* Header */}
      <div className="p-5 border-b border-surface-border bg-surface-subtle flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-on-surface">Değerlendirme Formu</h2>
          <p className="text-xs text-on-surface-variant">Lütfen aşağıdaki soruları cevaplayınız.</p>
        </div>
        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-xs font-mono font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              Çevrimdışı Mod
            </span>
          )}
          <span className="px-2.5 py-1 rounded bg-surface border border-surface-border text-xs font-semibold text-brand font-mono">
            {customSurvey.questions.length} Soru
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="space-y-4">
          {customSurvey.questions.map((q, idx) => {
            const id = q.id || `q_${idx + 1}`
            const hasError = !!errors[id]
            return (
              <div
                key={id}
                className={`p-4 rounded-lg border transition ${
                  hasError
                    ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20'
                    : 'border-surface-border bg-surface'
                }`}
              >
                <label className="block text-sm font-semibold text-on-surface mb-2">
                  <span className="text-brand mr-1.5">{idx + 1}.</span>
                  {q.label}
                  {q.required && <span className="text-red-500 ml-1">*</span>}
                </label>

                {['text'].includes(q.type) && (
                  <input
                    type="text"
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                    placeholder={q.placeholder || 'Yanıtınızı yazın...'}
                  />
                )}

                {['number'].includes(q.type) && (
                  <input
                    type="number"
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                    placeholder={q.placeholder || 'Sayısal değer'}
                  />
                )}

                {['multitext'].includes(q.type) && (
                  <textarea
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition resize-none"
                    placeholder={q.placeholder || 'Görüşlerinizi yazın...'}
                  />
                )}

                {['select', 'dropdown'].includes(q.type) && (
                  <select
                    value={answers[id] || ''}
                    onChange={(e) => handleChange(id, e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-surface border border-surface-border rounded-lg text-on-surface transition"
                  >
                    <option value="">Seçiniz</option>
                    {(q.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}

                {['likert', 'scale', 'rating'].includes(q.type) && (
                  <div className="space-y-1.5 mt-2">
                    <div className="grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5].map((val) => {
                        const isSelected = String(answers[id]) === String(val)
                        return (
                          <button
                            type="button"
                            key={val}
                            onClick={() => handleChange(id, val)}
                            className={`py-2.5 rounded-lg border text-center transition font-semibold text-sm ${
                              isSelected
                                ? 'bg-brand text-white border-brand shadow-xs'
                                : 'bg-surface-subtle border-surface-border text-on-surface hover:border-brand/50'
                            }`}
                          >
                            {val}
                          </button>
                        )
                      })}
                    </div>
                    <div className="flex justify-between text-[11px] text-on-surface-variant px-1">
                      <span>1: Katılmıyorum</span>
                      <span>5: Katılıyorum</span>
                    </div>
                  </div>
                )}

                {['radio', 'options'].includes(q.type) && Array.isArray(q.options) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    {q.options.map((opt) => {
                      const isSelected = answers[id] === opt
                      return (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => handleChange(id, opt)}
                          className={`px-3 py-2 rounded-lg border text-left text-xs sm:text-sm font-medium transition flex items-center gap-2 ${
                            isSelected
                              ? 'bg-brand text-white border-brand font-semibold'
                              : 'bg-surface-subtle border-surface-border text-on-surface hover:border-brand/40'
                          }`}
                        >
                          <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isSelected ? 'border-white bg-white' : 'border-surface-border'}`}>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-brand"></span>}
                          </span>
                          <span>{opt}</span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {hasError && (
                  <p className="text-red-500 text-xs mt-1.5">
                    Bu soru zorunludur.
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {submitError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 text-xs">
            {submitError}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between items-center pt-4 border-t border-surface-border">
          <button
            onClick={handleClearForm}
            className="text-xs font-medium text-on-surface-variant hover:text-on-surface transition"
          >
            Temizle
          </button>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting || isSubmitted}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-brand text-white hover:bg-brand-hover disabled:opacity-50 transition shadow-xs"
          >
            {isSubmitting ? 'Kaydediliyor...' : isSubmitted ? 'Kaydedildi' : 'Formu Tamamla'}
          </button>
        </div>
      </div>
    </div>
  )
})

SurveyForm.displayName = 'SurveyForm'

export default SurveyForm
