import { memo, useEffect, useMemo, useState } from 'react'
import { getSurveyConfig, saveSurveyResponse } from '../services/database.service.js'

const SurveyForm = memo(({ currentStage, videoStages, surveyData, onPageComplete, finalResult, currentUser, userData, onSurveyStageCountChange }) => {
  // currentStage - videoStages = anket sayfası (1, 2, veya 3)
  const [customSurvey, setCustomSurvey] = useState(null)
  const [isDynamicSurvey, setIsDynamicSurvey] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const surveyPage = currentStage - videoStages

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    education: '',
    income: '',
    likert1: '',
    likert2: '',
    likert3: '',
    likert4: '',
    likert5: '',
    openQuestion1: '',
    openQuestion2: '',
    openQuestion3: '',
  })

  const [dynamicAnswers, setDynamicAnswers] = useState({})

  // Survey config yükle
  const [surveyLoading, setSurveyLoading] = useState(true)

  // Survey config yükle (kullanıcının grubuna göre)
  useEffect(() => {
    const load = async () => {
      setSurveyLoading(true)
      try {
        // Her zaman Ortak Sorular'ı (Tümü) yükle
        const config = await getSurveyConfig('Tümü')
        if (config?.published && Array.isArray(config.questions) && config.questions.length) {
          setCustomSurvey(config)
          // Eğer video aşamaları bittiyse, dinamik ortak sorulara geç
          if (surveyPage > 3 || (videoStages > 0 && currentStage >= videoStages)) {
            setIsDynamicSurvey(true)
            onSurveyStageCountChange?.(1)
            const initial = {}
            config.questions.forEach((q, idx) => {
              const id = q.id || `q_${idx + 1}`
              initial[id] = ''
            })
            setDynamicAnswers(initial)
          } else {
            setIsDynamicSurvey(false)
            onSurveyStageCountChange?.(3)
          }
        } else {
          setIsDynamicSurvey(false)
          onSurveyStageCountChange?.(3)
        }
      } catch (error) {
        setIsDynamicSurvey(false)
        onSurveyStageCountChange?.(3)
      } finally {
        setSurveyLoading(false)
      }
    }
    load()
  }, [onSurveyStageCountChange, userData?.group, surveyPage, videoStages, currentStage])

  // Önceki survey data'yı yükle
  useEffect(() => {
    if (surveyData) {
      setFormData(prev => ({ ...prev, ...surveyData }))
    }
  }, [surveyData])

  const [errors, setErrors] = useState({})

  const educationOptions = [
    'İLKÖĞRETİM',
    'ORTAOKUL',
    'LİSE',
    'ÖNLİSANS',
    'LİSANS',
    'YÜKSEKLİSANS',
    'DOKTORA'
  ]

  const incomeOptions = [
    'HİÇ KAZANCIM YOK',
    'ASGARI ÜCRET',
    '17.500 TL - 35.000 TL',
    '35.000 TL - 52.500 TL',
    '52.500 TL - 70.000 TL',
    '70.000 TL VE ÜZERİ'
  ]

  const likertOptions = [
    { value: '1', label: 'HİÇ KATILMIYORUM' },
    { value: '2', label: 'KATILMIYORUM' },
    { value: '3', label: 'KARARSIZIM' },
    { value: '4', label: 'KATILIYORUM' },
    { value: '5', label: 'TAMAMEN KATILIYORUM' },
  ]

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }))
    }
  }

  const dynamicQuestions = useMemo(() => (customSurvey?.questions || []).map((q, idx) => ({
    ...q,
    id: q.id || `q_${idx + 1}`,
  })), [customSurvey])

  const validateDynamic = () => {
    const newErrors = {}
    dynamicQuestions.forEach((q) => {
      if (q.required && !String(dynamicAnswers[q.id] || '').trim()) {
        newErrors[q.id] = 'Zorunlu'
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validatePage = (page) => {
    const newErrors = {}

    if (page === 1) {
      if (!formData.name.trim()) newErrors.name = 'AD-SOYAD zorunludur'
      if (!formData.name.trim() || formData.name.length < 2) newErrors.name = 'Geçerli bir ad-soyad girin'
      if (!formData.age.trim()) newErrors.age = 'YAŞ zorunludur'
      const ageNum = parseInt(formData.age)
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 120) newErrors.age = 'Geçerli bir yaş girin (18-120)'
      if (!formData.education) newErrors.education = 'EĞİTİM DURUMU zorunludur'
      if (!formData.income) newErrors.income = 'GELİR DÜZEYİ zorunludur'
    } else if (page === 2) {
      for (let i = 1; i <= 5; i++) {
        if (!formData[`likert${i}`]) {
          newErrors[`likert${i}`] = `SORU ${i} zorunludur`
        }
      }
    } else if (page === 3) {
      if (!formData.openQuestion1.trim()) newErrors.openQuestion1 = 'KLASİK SORU 1 zorunludur'
      if (!formData.openQuestion2.trim()) newErrors.openQuestion2 = 'KLASİK SORU 2 zorunludur'
      if (!formData.openQuestion3.trim()) newErrors.openQuestion3 = 'KLASİK SORU 3 zorunludur'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmitDynamic = async () => {
    if (!validateDynamic()) return
    if (isSubmitting) return // Çift tıklamayı önle

    setIsSubmitting(true)
    try {
      if (!currentUser?.uid) {
        alert('Oturum bulunamadı, lütfen tekrar giriş yapın.')
        setIsSubmitting(false)
        return
      }
      // Ortak Sorular cevaplarını kaydet
      const payload = {
        answers: dynamicAnswers,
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
      onPageComplete(payload)
    } catch (error) {
      // Dynamic survey save error
      alert(`Anket kaydedilirken hata: ${error.message}`)
      setIsSubmitting(false)
    }
  }

  const handleNext = async () => {
    if (isDynamicSurvey) {
      return handleSubmitDynamic()
    }

    if (!validatePage(surveyPage)) return
    if (isSubmitting) return // Çift tıklamayı önle

    let pageData = {}

    if (surveyPage === 1) {
      pageData = {
        name: formData.name,
        age: formData.age,
        education: formData.education,
        income: formData.income,
      }
    } else if (surveyPage === 2) {
      pageData = {
        likert1: formData.likert1,
        likert2: formData.likert2,
        likert3: formData.likert3,
        likert4: formData.likert4,
        likert5: formData.likert5,
      }
    } else if (surveyPage === 3) {
      setIsSubmitting(true)
      pageData = {
        openQuestion1: formData.openQuestion1,
        openQuestion2: formData.openQuestion2,
        openQuestion3: formData.openQuestion3,
      }

      // Son sayfa - tüm anketi kaydet
      try {
        const completeData = { ...surveyData, ...formData }
        if (!currentUser?.uid) {
          // Survey save skipped: currentUser missing
          alert('Oturum bulunamadı, lütfen tekrar giriş yapın.')
          setIsSubmitting(false)
          return
        }

        const responsePayload = {
          answers: completeData,
          finalResult: finalResult || null,
        }

        await saveSurveyResponse({
          userId: currentUser.uid,
          response: responsePayload,
          userMeta: { email: currentUser.email, type: userData?.type },
        })

        setIsSubmitting(false)
      } catch (error) {
        // Error saving survey
        alert(`Anket kaydedilirken hata: ${error.message}`)
        setIsSubmitting(false)
        return
      }
    }

    onPageComplete(pageData)
  }

  const handleClearForm = () => {
    setFormData({
      name: '',
      age: '',
      education: '',
      income: '',
      likert1: '',
      likert2: '',
      likert3: '',
      likert4: '',
      likert5: '',
      openQuestion1: '',
      openQuestion2: '',
      openQuestion3: '',
    })
    setErrors({})
  }

  // Dinamik anket görünümü
  if (isDynamicSurvey) {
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
        </div>

        <div className="p-8 bg-surface-container-low">
          <div className="space-y-6">
            {dynamicQuestions.map((q) => (
              <div key={q.id} className={`bg-surface-container rounded-md3-large p-6 border-2 ${errors[q.id] ? 'border-error' : 'border-transparent'}`}>
                <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                  <span className="material-symbols-rounded text-xl">help</span>
                  {q.label} {q.required && <span className="text-error">*</span>}
                </label>

                {['text'].includes(q.type) && (
                  <input
                    type="text"
                    value={dynamicAnswers[q.id] || ''}
                    onChange={(e) => setDynamicAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none"
                    placeholder={q.placeholder || ''}
                  />
                )}

                {['number'].includes(q.type) && (
                  <input
                    type="number"
                    value={dynamicAnswers[q.id] || ''}
                    onChange={(e) => setDynamicAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none"
                    placeholder={q.placeholder || ''}
                  />
                )}

                {['multitext'].includes(q.type) && (
                  <textarea
                    value={dynamicAnswers[q.id] || ''}
                    onChange={(e) => setDynamicAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    rows="5"
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none resize-none"
                    placeholder={q.placeholder || ''}
                  />
                )}

                {['select', 'dropdown'].includes(q.type) && (
                  <select
                    value={dynamicAnswers[q.id] || ''}
                    onChange={(e) => setDynamicAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none"
                  >
                    <option value="">Seçiniz</option>
                    {(q.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}

                {errors[q.id] && <p className="text-error text-sm mt-2 flex items-center gap-1">
                  <span className="material-symbols-rounded text-base">error</span>
                  {errors[q.id]}
                </p>}
              </div>
            ))}
          </div>

          <div className="flex justify-end items-center mt-8 pt-6 border-t-2 border-outline-variant">
            <button
              onClick={handleSubmitDynamic}
              disabled={isSubmitting}
              className={`px-8 py-3 rounded-md3-full transition-colors font-medium flex items-center gap-2 shadow-md hover:shadow-lg ${isSubmitting
                ? 'bg-outline text-on-surface-variant cursor-not-allowed'
                : 'bg-primary text-on-primary hover:bg-primary-dark'
                }`}
            >
              <span className="material-symbols-rounded">{isSubmitting ? 'hourglass_empty' : 'check_circle'}</span>
              <span>{isSubmitting ? 'Gönderiliyor...' : 'Gönder'}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Eğer anket ayarları henüz yükleniyorsa gösterilecek ekran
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

  return (
    <div className="w-full max-w-4xl mx-auto bg-surface rounded-md3-extra-large shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-primary-dark text-on-primary p-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="material-symbols-rounded text-4xl">assignment</span>
          <div>
            <h2 className="text-3xl font-bold">DOKTORA ANKET ÇALIŞMASI</h2>
            <p className="text-sm text-primary-light mt-1">Akademik Araştırma Anketi</p>
          </div>
        </div>
        <div className="bg-white/10 backdrop-blur-sm rounded-md3-large p-4 mt-4">
          <p className="text-sm leading-relaxed">
            Bu çalışmada kullanılabilecek kişisel verileriniz <strong>tamamen gizli</strong> olacaktır. Sadece akademik amaçlarla kullanılacak ve üçüncü şahıslarla paylaşılmayacaktır.
          </p>
        </div>
        {finalResult && (
          <div className="bg-primary-container text-on-primary-container rounded-md3-large p-4 mt-4 flex items-center gap-3">
            <span className="material-symbols-rounded text-2xl">psychology</span>
            <div>
              <p className="text-xs opacity-80">Video Analizi Sonucunuz</p>
              <p className="text-lg font-bold">{finalResult}</p>
            </div>
          </div>
        )}
      </div>

      {/* Form Content */}
      <div className="p-8 bg-surface-container-low">
        {/* Page 1: Demografik Bilgiler */}
        {surveyPage === 1 && (
          <div className="space-y-6">
            <div className="bg-primary/10 rounded-md3-medium p-4 mb-6">
              <h3 className="text-lg font-semibold text-on-surface flex items-center gap-2">
                <span className="material-symbols-rounded">person</span>
                Demografik Bilgiler
              </h3>
              <p className="text-sm text-on-surface-variant mt-1">Lütfen aşağıdaki bilgileri eksiksiz doldurunuz</p>
            </div>

            {/* AD-SOYAD */}
            <div className="bg-surface-container rounded-md3-large p-6">
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">badge</span>
                AD-SOYAD <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Adınız ve soyadınız"
                spellCheck="false"
                className={`w-full px-4 py-3 bg-surface-container-high text-on-surface placeholder:text-on-surface-variant rounded-md3-medium border-2 ${errors.name ? 'border-error' : 'border-outline'} focus:border-primary focus:outline-none transition-colors whitespace-normal`}
              />
              {errors.name && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.name}
              </p>}
            </div>

            {/* YAŞ */}
            <div className="bg-surface-container rounded-md3-large p-6">
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">cake</span>
                YAŞ <span className="text-error">*</span>
              </label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => handleChange('age', e.target.value)}
                placeholder="Yaşınız"
                className={`w-full px-4 py-3 bg-surface-container-high text-on-surface placeholder:text-on-surface-variant rounded-md3-medium border-2 ${errors.age ? 'border-error' : 'border-outline'} focus:border-primary focus:outline-none transition-colors`}
              />
              {errors.age && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.age}
              </p>}
            </div>

            {/* EĞİTİM DURUMU */}
            <div className={`bg-surface-container rounded-md3-large p-6 border-2 ${errors.education ? 'border-error' : 'border-transparent'}`}>
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">school</span>
                EĞİTİM DURUMU <span className="text-error">*</span>
              </label>
              <p className="text-sm text-on-surface-variant mb-3">En son bitirdiğiniz seçeneği işaretleyiniz</p>
              <div className="space-y-2">
                <div className="relative">
                  <select
                    value={formData.education}
                    onChange={(e) => handleChange('education', e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none appearance-none transition-colors"
                  >
                    <option value="">Seçiniz</option>
                    {educationOptions.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <span className="material-symbols-rounded absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                    arrow_drop_down
                  </span>
                </div>
              </div>
              {errors.education && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.education}
              </p>}
            </div>

            {/* GELİR DÜZEYİ */}
            <div className={`bg-surface-container rounded-md3-large p-6 border-2 ${errors.income ? 'border-error' : 'border-transparent'}`}>
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">payments</span>
                GELİR DÜZEYİ <span className="text-error">*</span>
              </label>
              <div className="space-y-2">
                <div className="relative">
                  <select
                    value={formData.income}
                    onChange={(e) => handleChange('income', e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-high text-on-surface rounded-md3-medium border-2 border-outline focus:border-primary focus:outline-none appearance-none transition-colors"
                  >
                    <option value="">Seçiniz</option>
                    {incomeOptions.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <span className="material-symbols-rounded absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                    arrow_drop_down
                  </span>
                </div>
              </div>
              {errors.income && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.income}
              </p>}
            </div>
          </div>
        )}

        {/* Page 2: Likert Soruları */}
        {surveyPage === 2 && (
          <div className="space-y-6">
            <div className="bg-primary-container text-on-primary-container rounded-md3-medium p-4 mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <span className="material-symbols-rounded">checklist</span>
                Değerlendirme Soruları
              </h3>
              <p className="text-sm mt-1 opacity-80">Aşağıdaki sorulara lütfen en yakın seçeneği işaretleyiniz</p>
            </div>

            {[1, 2, 3, 4, 5].map((num) => (
              <div key={num} className={`bg-surface-container rounded-md3-large p-6 border-2 ${errors[`likert${num}`] ? 'border-error' : 'border-transparent'}`}>
                <label className="block text-base font-medium text-on-surface mb-4 flex items-center gap-2">
                  <span className="material-symbols-rounded text-xl">radio_button_checked</span>
                  SORU {num} <span className="text-error">*</span>
                </label>
                <div className="space-y-2">
                  {likertOptions.map((option) => (
                    <label key={option.value} className="flex items-center space-x-3 cursor-pointer hover:bg-surface-container-high p-3 rounded-md3-medium transition-colors group">
                      <input
                        type="radio"
                        name={`likert${num}`}
                        value={option.value}
                        checked={formData[`likert${num}`] === option.value}
                        onChange={(e) => handleChange(`likert${num}`, e.target.value)}
                        className="w-5 h-5 text-primary focus:ring-primary accent-primary"
                      />
                      <span className="text-sm text-on-surface group-hover:text-primary transition-colors">{option.label}</span>
                    </label>
                  ))}
                </div>
                {errors[`likert${num}`] && <p className="text-error text-sm mt-3 flex items-center gap-1">
                  <span className="material-symbols-rounded text-base">error</span>
                  {errors[`likert${num}`]}
                </p>}
              </div>
            ))}
          </div>
        )}

        {/* Page 3: Açık Uçlu Sorular */}
        {surveyPage === 3 && (
          <div className="space-y-6">
            <div className="bg-primary-container text-on-primary-container rounded-md3-medium p-4 mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <span className="material-symbols-rounded">edit_note</span>
                Açık Uçlu Sorular
              </h3>
              <p className="text-sm mt-1 opacity-80">Aşağıdaki sorulara lütfen açık şekilde cevap veriniz</p>
            </div>

            <div className="bg-surface-container rounded-md3-large p-6">
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">create</span>
                KLASİK SORU 1 <span className="text-error">*</span>
              </label>
              <textarea
                value={formData.openQuestion1}
                onChange={(e) => handleChange('openQuestion1', e.target.value)}
                placeholder="Cevabınızı buraya yazınız..."
                rows="5"
                className={`w-full px-4 py-3 bg-surface-container-high text-on-surface placeholder:text-on-surface-variant rounded-md3-medium border-2 ${errors.openQuestion1 ? 'border-error' : 'border-outline'} focus:border-primary focus:outline-none transition-colors resize-none`}
              />
              {errors.openQuestion1 && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.openQuestion1}
              </p>}
            </div>

            <div className="bg-surface-container rounded-md3-large p-6">
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">create</span>
                KLASİK SORU 2 <span className="text-error">*</span>
              </label>
              <textarea
                value={formData.openQuestion2}
                onChange={(e) => handleChange('openQuestion2', e.target.value)}
                placeholder="Cevabınızı buraya yazınız..."
                rows="5"
                className={`w-full px-4 py-3 bg-surface-container-high text-on-surface placeholder:text-on-surface-variant rounded-md3-medium border-2 ${errors.openQuestion2 ? 'border-error' : 'border-outline'} focus:border-primary focus:outline-none transition-colors resize-none`}
              />
              {errors.openQuestion2 && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.openQuestion2}
              </p>}
            </div>

            <div className="bg-surface-container rounded-md3-large p-6">
              <label className="block text-base font-medium text-on-surface mb-3 flex items-center gap-2">
                <span className="material-symbols-rounded text-xl">create</span>
                KLASİK SORU 3 <span className="text-error">*</span>
              </label>
              <textarea
                value={formData.openQuestion3}
                onChange={(e) => handleChange('openQuestion3', e.target.value)}
                placeholder="Cevabınızı buraya yazınız..."
                rows="5"
                className={`w-full px-4 py-3 bg-surface-container-high text-on-surface placeholder:text-on-surface-variant rounded-md3-medium border-2 ${errors.openQuestion3 ? 'border-error' : 'border-outline'} focus:border-primary focus:outline-none transition-colors resize-none`}
              />
              {errors.openQuestion3 && <p className="text-error text-sm mt-2 flex items-center gap-1">
                <span className="material-symbols-rounded text-base">error</span>
                {errors.openQuestion3}
              </p>}
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center mt-8 pt-6 border-t-2 border-outline-variant">
          <button
            onClick={handleClearForm}
            className="text-primary hover:text-primary-dark text-sm font-medium flex items-center gap-1 px-4 py-2 rounded-md3-medium hover:bg-primary/10 transition-colors"
          >
            <span className="material-symbols-rounded text-base">refresh</span>
            Formu Temizle
          </button>

          <button
            onClick={handleNext}
            disabled={isSubmitting && surveyPage === 3}
            className={`px-8 py-3 rounded-md3-full transition-colors font-medium flex items-center gap-2 shadow-md hover:shadow-lg ${isSubmitting && surveyPage === 3
              ? 'bg-outline text-on-surface-variant cursor-not-allowed'
              : 'bg-primary text-on-primary hover:bg-primary-dark'
              }`}
          >
            {surveyPage === 3 ? (
              <>
                <span className="material-symbols-rounded">{isSubmitting ? 'hourglass_empty' : 'check_circle'}</span>
                <span>{isSubmitting ? 'Gönderiliyor...' : 'Gönder'}</span>
              </>
            ) : (
              <>
                <span>İleri</span>
                <span className="material-symbols-rounded">arrow_forward</span>
              </>
            )}
          </button>
        </div>

        {/* Page Indicator */}
        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 bg-surface-container rounded-md3-full px-6 py-3">
            <span className="material-symbols-rounded text-primary">assignment</span>
            <span className="text-sm font-medium text-on-surface">
              Anket Aşaması <span className="text-primary">{surveyPage}</span> / 3
            </span>
          </div>
        </div>
      </div>
    </div>
  )
})

SurveyForm.displayName = 'SurveyForm'

export default SurveyForm
