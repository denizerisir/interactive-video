/**
 * Demografik Katmanlama ve Deneysel Kohort Yardımcıları
 * 
 * Standartlar:
 * - Eğitim = 'Lisans', 'Yüksek Lisans', 'Doktora' VE Gelir = '60000-90000', '90000+' ise -> AB
 * - Diğer tüm kombinasyonlar -> C1
 * - Ardışık Dengeleme (Quasi-Randomization): Kontrol ⇄ Deney
 * - Kota Tavanı: 100 kişi / kohort
 */

export const isHighEducation = (education) => {
  return ['Lisans', 'Yüksek Lisans', 'Doktora'].includes(education)
}

export const isHighIncome = (income) => {
  return ['60000-90000', '90000+'].includes(income)
}

export const determineUserCategory = (education, income) => {
  return (isHighEducation(education) && isHighIncome(income)) ? 'AB' : 'C1'
}

export const getNextAlternatingGroup = (lastGroup) => {
  return lastGroup === 'Kontrol' ? 'Deney' : 'Kontrol'
}

export const validateCohortQuota = (currentCount, maxQuota = 100) => {
  if (typeof currentCount === 'number' && currentCount >= maxQuota) {
    throw new Error(`Kayıt kotası dolmuştur (${currentCount}/${maxQuota}).`)
  }
  return true
}

export const FALLBACK_VIDEOS = [
  '/videos/video-sky.mp4',
  '/videos/video-cat.mp4',
  '/videos/video-dog.mp4',
  '/videos/video-cat-2.mp4',
  '/videos/video-dog-2.mp4',
]

export const generateParticipantEmail = (fullName, education, income) => {
  if (!fullName || typeof fullName !== 'string') return ''
  const transliterated = fullName
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

  if (!transliterated) return ''
  const category = determineUserCategory(education, income)
  const prefix = category === 'AB' ? 'ab' : 'c1'
  return `${prefix}_${transliterated}@videodeney.com`
}

export const normalizeVideoUrl = (rawUrl, fallbackIndex = 0) => {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return FALLBACK_VIDEOS[Math.abs(fallbackIndex) % FALLBACK_VIDEOS.length]
  }
  const trimmed = rawUrl.trim()
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return trimmed
  }
  if (trimmed.startsWith('/')) {
    return trimmed
  }
  if (trimmed.startsWith('videos/')) {
    return `/${trimmed}`
  }
  return `/videos/${trimmed}`
}
