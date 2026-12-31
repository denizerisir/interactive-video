/**
 * RFC 4180 uyumlu CSV hücre kaçış ve anket dışa aktarım yardımcısı.
 */
export const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

const formatSubmittedDate = (submittedAt) => {
  if (!submittedAt) return '-'
  const dateObj = submittedAt?.seconds
    ? new Date(submittedAt.seconds * 1000)
    : new Date(submittedAt)
  return Number.isNaN(dateObj.getTime()) ? '-' : dateObj.toLocaleString('tr-TR')
}

/**
 * Yanıtları commonQuestions sırasına göre hizalayarak CSV metni üretir.
 * Opsiyonel sorular boş bırakıldığında sütun kayması yaşanmaz.
 */
export const buildSurveyCsv = ({
  responses = [],
  usersMap = new Map(),
  commonQuestions = [],
  getVideosForGroup = () => [],
} = {}) => {
  const getUser = (resp) => {
    const id = resp.userRef || resp.uid
    if (usersMap instanceof Map) {
      return usersMap.get(id) || {}
    }
    return usersMap?.[id] || {}
  }

  const maxChoiceIndex = responses.reduce((max, resp) => {
    const keys = resp.videoChoices ? Object.keys(resp.videoChoices) : []
    const stageNums = keys
      .filter((k) => k.startsWith('choice_'))
      .map((k) => parseInt(k.split('_')[1], 10))
      .filter(Number.isFinite)
    const localMax = stageNums.length ? Math.max(...stageNums) : 0
    return Math.max(max, localMax)
  }, 0)

  const choiceHeaders = []
  for (let i = 1; i <= maxChoiceIndex; i++) {
    choiceHeaders.push(`Aşama ${i} Video`)
    choiceHeaders.push(`Aşama ${i} Seçim`)
  }

  const baseHeaders = [
    'Ad Soyad',
    'E-posta',
    'Grup',
    'Kategori',
    'Yaş',
    'Eğitim',
    'Gelir',
    'Nihai Sonuç',
    'Yanıt Tarihi',
  ]
  const questionHeaders = commonQuestions.map((q, idx) => q.label || q.id || `Soru ${idx + 1}`)
  const headers = [...baseHeaders, ...questionHeaders, ...choiceHeaders]

  const rows = responses.map((resp) => {
    const user = getUser(resp)
    const groupName = user.group || resp.group || 'Tümü'
    const videosForGroup = getVideosForGroup(groupName) || []
    const answers = resp.answers && typeof resp.answers === 'object' ? resp.answers : {}

    const baseValues = [
      user.fullName || '-',
      user.email || resp.userEmail || '-',
      user.group || resp.group || '-',
      user.type || '-',
      user.age ?? '-',
      user.education || '-',
      user.income || '-',
      resp.finalResult || resp.choice || '-',
      formatSubmittedDate(resp.submittedAt),
    ]

    // Sütun kaymasını önlemek için doğrudan commonQuestions şeması üzerinden eşle
    const orderedAnswers = commonQuestions.map((q, idx) => {
      const qId = q.id || `q_${idx + 1}`
      return answers[qId] ?? ''
    })

    const choiceValues = []
    for (let i = 1; i <= maxChoiceIndex; i++) {
      const choiceKey = `choice_${i}`
      const videoLabel = videosForGroup[i - 1]?.label || `Aşama ${i}`
      choiceValues.push(videoLabel)
      choiceValues.push(resp.videoChoices?.[choiceKey] ?? '')
    }

    return [...baseValues, ...orderedAnswers, ...choiceValues].map(escapeCsvCell).join(',')
  })

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')
}
