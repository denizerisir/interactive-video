import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../config/firebase.js'
import { validateCohortQuota } from '../utils/demographics.js'

const getConfigIdForGroup = (group = 'Tümü') => {
  if (group === 'Tümü') return 'survey-tumu'
  if (group === 'Kontrol') return 'survey-kontrol'
  return 'survey-deney'
}

const MAX_PROGRESS_STAGES = 15

export const deleteUser = async (userId) => {
  try {
    await deleteDoc(doc(db, 'users', userId))
  } catch (error) {
    throw new Error(`Kullanıcı silinemedi: ${error.message}`)
  }
}

const ACTIVE_SURVEY_ID = 'current'
const PENDING_SYNC_KEY = 'iv_pending_surveys'

export const recordChoice = async (userId, stage, choice, finalResult) => {
  try {
    const data = {
      [`choice_${stage}`]: choice,
      [`timestamp_${stage}`]: serverTimestamp(),
    }

    if (finalResult) {
      data.choice = finalResult
      data.choiceTimestamp = serverTimestamp()
      data.completedAt = serverTimestamp()
    }

    await setDoc(doc(db, 'users', userId), data, { merge: true })
  } catch (error) {
    throw new Error(`Seçim kaydedilemedi: ${error.message}`)
  }
}

export const resetUserProgress = async (userId) => {
  try {
    const clearPayload = {
      choice: deleteField(),
      choiceTimestamp: deleteField(),
      completedAt: deleteField(),
      survey: deleteField(),
      videoProgress: deleteField(),
    }
    for (let i = 1; i <= MAX_PROGRESS_STAGES; i++) {
      clearPayload[`choice_${i}`] = deleteField()
      clearPayload[`timestamp_${i}`] = deleteField()
    }
    await updateDoc(doc(db, 'users', userId), clearPayload)
  } catch (error) {
    throw new Error(`İlerleme sıfırlanamadı: ${error.message}`)
  }
}

export const getAllUsers = async () => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)

    return snapshot.docs.map((d) => ({
      uid: d.id,
      ...d.data(),
    }))
  } catch (error) {
    throw new Error(`Kullanıcılar yüklenemedi: ${error.message}`)
  }
}

export const approveUser = async (userId) => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isApproved: true,
    })
  } catch (error) {
    throw new Error(`Kullanıcı onaylanamadı: ${error.message}`)
  }
}

export const unapproveUser = async (userId) => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isApproved: false,
    })
  } catch (error) {
    throw new Error(`Onay kaldırılırken hata: ${error.message}`)
  }
}

export const updateUser = async (userId, updateData) => {
  try {
    await updateDoc(doc(db, 'users', userId), updateData)
  } catch (error) {
    throw new Error(`Kullanıcı güncellenemedi: ${error.message}`)
  }
}

export const getCategoryCount = async (category) => {
  try {
    const usersQuery = query(collection(db, 'users'), where('type', '==', category))
    const snapshot = await getDocs(usersQuery)
    return snapshot.docs.filter((d) => d.data().group !== 'Admin').length
  } catch (error) {
    throw new Error(`Kategori sayısı alınamadı: ${error.message}`)
  }
}

export const getGroupCount = async (category, group) => {
  try {
    const usersQuery = query(
      collection(db, 'users'),
      where('type', '==', category),
      where('group', '==', group)
    )
    const snapshot = await getDocs(usersQuery)
    return snapshot.size
  } catch (error) {
    throw new Error(`Grup sayısı alınamadı: ${error.message}`)
  }
}

// Auth hesabı oluşturulmadan önce hızlı kota ön kontrolü
export const checkCohortQuotaAvailable = async (category) => {
  const metricsDocRef = doc(db, 'system_metrics', 'cohort_counters')
  try {
    const metricsSnap = await getDoc(metricsDocRef)
    if (!metricsSnap.exists()) return true
    const data = metricsSnap.data()
    const currentCount = data[`count_${category}`] || 0
    return validateCohortQuota(currentCount, 100)
  } catch (error) {
    if (error.message?.includes('kotası dolmuştur')) {
      throw new Error(`${category} kategorisi için kayıt kotası dolmuştur (100/100).`)
    }
    // Ön kontrol okuma hatası durumunda kesin kontrol transaction'a bırakılır
    return true
  }
}

// Atomik Kota ve Grup Atama (Firestore Transaction)
export const assignUserCohortAtomic = async (category) => {
  const metricsDocRef = doc(db, 'system_metrics', 'cohort_counters')
  try {
    const result = await runTransaction(db, async (transaction) => {
      const metricsDoc = await transaction.get(metricsDocRef)
      let data = {
        count_AB: 0,
        count_C1: 0,
        lastGroup_AB: null,
        lastGroup_C1: null,
      }

      if (metricsDoc.exists()) {
        data = { ...data, ...metricsDoc.data() }
      }

      const countKey = `count_${category}`
      const lastGroupKey = `lastGroup_${category}`
      const currentCount = data[countKey] || 0

      if (currentCount >= 100) {
        throw new Error(`${category} kategorisi için kayıt kotası dolmuştur (100/100).`)
      }

      const lastGroup = data[lastGroupKey]
      const nextGroup = lastGroup === 'Kontrol' ? 'Deney' : 'Kontrol'

      transaction.set(metricsDocRef, {
        [countKey]: currentCount + 1,
        [lastGroupKey]: nextGroup,
        updatedAt: serverTimestamp(),
      }, { merge: true })

      return {
        group: nextGroup,
        assignedCount: currentCount + 1,
      }
    })

    return result
  } catch (error) {
    // Transaction hatası durumunda güvenli fallback
    if (error.message?.includes('kotası dolmuştur')) {
      throw error
    }
    const lastGroup = await getLastRegisteredGroup(category).catch(() => null)
    return {
      group: lastGroup === 'Kontrol' ? 'Deney' : 'Kontrol',
      assignedCount: null,
    }
  }
}

// Verilen kategori için en son kaydın hangi gruba ait olduğunu döndürür (Kontrol / Deney)
export const getLastRegisteredGroup = async (category) => {
  try {
    const groupQuery = query(
      collection(db, 'group_assignments'),
      orderBy('createdAt', 'desc')
    )
    const snapshot = await getDocs(groupQuery)
    if (snapshot.empty) return null
    for (const docSnap of snapshot.docs) {
      const data = docSnap.data()
      if ((!category || data?.category === category) && (data?.group === 'Kontrol' || data?.group === 'Deney')) {
        return data.group
      }
    }
    return null
  } catch (error) {
    throw new Error(`Son kayıt grubuna ulaşılamadı: ${error.message}`)
  }
}

export const deleteTestUsers = async () => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)
    let deletedCount = 0

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data()
      if (data.email && data.email.endsWith('@videodeney.com')) {
        await deleteDoc(doc(db, 'users', docSnap.id))
        deletedCount++
      }
    }

    return deletedCount
  } catch (error) {
    throw new Error(`Test kullanıcıları silinemedi: ${error.message}`)
  }
}

// Offline Kuyruk ve Otomatik Senkronizasyon ile Anket Kaydı
export const saveSurveyResponse = async ({ surveyId = ACTIVE_SURVEY_ID, userId, response, userMeta = {} }) => {
  if (!userId) throw new Error('userId gerekli')

  const payload = {
    ...response,
    userRef: userId,
    userEmail: userMeta.email || null,
    userType: userMeta.type || null,
    submittedAt: serverTimestamp(),
  }

  try {
    if (!navigator.onLine) {
      throw new Error('OFFLINE')
    }

    await setDoc(doc(db, 'surveys', surveyId, 'responses', userId), payload, { merge: true })

    await setDoc(doc(db, 'users', userId), {
      lastSurveyId: surveyId,
      surveySummary: {
        surveyId,
        submittedAt: serverTimestamp(),
      }
    }, { merge: true })

    return { success: true, offline: false }
  } catch (error) {
    // Offline ise veya ağ hatası aldıysa yerel kuyruğa upsert et (duplicate önleme)
    try {
      const pendingRaw = localStorage.getItem(PENDING_SYNC_KEY)
      const parsed = pendingRaw ? JSON.parse(pendingRaw) : []
      const pendingList = Array.isArray(parsed) ? parsed : []
      const newEntry = {
        surveyId,
        userId,
        response,
        userMeta,
        queuedAt: new Date().toISOString(),
      }
      const existingIndex = pendingList.findIndex(
        (item) => item.surveyId === surveyId && item.userId === userId
      )
      if (existingIndex !== -1) {
        pendingList[existingIndex] = newEntry
      } else {
        pendingList.push(newEntry)
      }
      localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(pendingList))
      return { success: true, offline: true }
    } catch {
      throw new Error(`Anket kaydedilemedi: ${error.message}`)
    }
  }
}

let isSyncing = false

// Bekleyen anket yanıtlarını Firestore ile senkronize et
export const syncPendingSurveys = async () => {
  if (isSyncing) return 0
  isSyncing = true
  try {
    const pendingRaw = localStorage.getItem(PENDING_SYNC_KEY)
    if (!pendingRaw) return 0
    const pendingList = JSON.parse(pendingRaw)
    if (!Array.isArray(pendingList) || pendingList.length === 0) return 0

    let syncedCount = 0
    const remaining = []

    for (const item of pendingList) {
      try {
        await setDoc(doc(db, 'surveys', item.surveyId, 'responses', item.userId), {
          ...item.response,
          userRef: item.userId,
          userEmail: item.userMeta?.email || null,
          userType: item.userMeta?.type || null,
          submittedAt: serverTimestamp(),
          syncedFromOffline: true,
        }, { merge: true })

        await setDoc(doc(db, 'users', item.userId), {
          lastSurveyId: item.surveyId,
          surveySummary: {
            surveyId: item.surveyId,
            submittedAt: serverTimestamp(),
          }
        }, { merge: true })

        syncedCount++
      } catch {
        remaining.push(item)
      }
    }

    if (remaining.length > 0) {
      localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(remaining))
    } else {
      localStorage.removeItem(PENDING_SYNC_KEY)
    }

    return syncedCount
  } catch (e) {
    console.warn('[Sync] Offline kuyruk senkronizasyon hatası:', e)
    return 0
  } finally {
    isSyncing = false
  }
}

// Otomatik internet bağlantısı dinleyicisi ve başlangıç senkronizasyonu
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    syncPendingSurveys()
  })
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    syncPendingSurveys()
  }
}

export const saveVideoProgress = async (userId, { currentStage, catCount, dogCount, finalResult, status }) => {
  try {
    const videoProgressData = {
      currentStage,
      catCount,
      dogCount,
      finalResult,
      status, // 'in-progress', 'completed'
      lastUpdated: serverTimestamp(),
    }

    if (status === 'completed') {
      videoProgressData.completedAt = serverTimestamp()
    }

    await setDoc(doc(db, 'users', userId), {
      videoProgress: videoProgressData
    }, { merge: true })
  } catch (error) {
    throw new Error(`Video ilerleme kaydedilemedi: ${error.message}`)
  }
}

export const getSurveyConfig = async (group = 'Tümü') => {
  const configId = getConfigIdForGroup(group)
  const snap = await getDoc(doc(db, 'config', configId))
  if (!snap.exists()) return null
  return snap.data()
}

export const getSurveyResponses = async (surveyId = ACTIVE_SURVEY_ID) => {
  const responsesQuery = query(collection(db, 'surveys', surveyId, 'responses'))
  const snapshot = await getDocs(responsesQuery)
  return snapshot.docs.map((d) => ({ uid: d.id, ...d.data() }))
}

export const deleteSurveyResponse = async (userId, surveyId = ACTIVE_SURVEY_ID) => {
  if (!userId) throw new Error('userId gerekli')
  try {
    // 1. Olası koleksiyon yollarındaki anket yanıtlarını paralel olarak sil
    const surveyIds = [...new Set([surveyId, 'survey-tumu', 'survey-kontrol', 'survey-deney'])]
    await Promise.allSettled(
      surveyIds.map((id) => deleteDoc(doc(db, 'surveys', id, 'responses', userId)))
    )

    // 2. Kullanıcı belgesindeki anket ve video seçim verilerini temizle
    const clearPayload = {
      lastSurveyId: deleteField(),
      surveySummary: deleteField(),
      survey: deleteField(),
      videoProgress: deleteField(),
      choice: deleteField(),
      choiceTimestamp: deleteField(),
      completedAt: deleteField(),
    }
    for (let i = 1; i <= MAX_PROGRESS_STAGES; i++) {
      clearPayload[`choice_${i}`] = deleteField()
      clearPayload[`timestamp_${i}`] = deleteField()
    }
    await updateDoc(doc(db, 'users', userId), clearPayload).catch(() => {})

    return true
  } catch (error) {
    throw new Error(`Anket yanıtı silinemedi: ${error.message}`)
  }
}

export const migrateLegacySurveys = async (surveyId = ACTIVE_SURVEY_ID) => {
  try {
    const usersSnap = await getDocs(collection(db, 'users'))
    const migrations = usersSnap.docs.map(async (userDoc) => {
      const data = userDoc.data()
      const survey = data.survey
      if (!survey) return null

      const payload = {
        answers: survey.answers || survey,
        finalResult: survey.finalResult || data.choice || null,
        userRef: userDoc.id,
        userEmail: data.email || null,
        userType: data.type || null,
        submittedAt: survey.submittedAt || serverTimestamp(),
      }

      await setDoc(doc(db, 'surveys', surveyId, 'responses', userDoc.id), payload, { merge: true })
      await setDoc(doc(db, 'users', userDoc.id), {
        lastSurveyId: surveyId,
        surveySummary: {
          surveyId,
          submittedAt: serverTimestamp(),
        }
      }, { merge: true })

      return userDoc.id
    })

    await Promise.all(migrations)
  } catch (error) {
    throw new Error(`Veri taşıma başarısız: ${error.message}`)
  }
}

export const saveSurveyConfig = async (config, group = 'Tümü') => {
  const configId = getConfigIdForGroup(group)
  await setDoc(doc(db, 'config', configId), {
    ...config,
    group,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

export const publishSurveyConfig = async (config, group = 'Tümü') => {
  const configId = getConfigIdForGroup(group)
  await setDoc(doc(db, 'config', configId), {
    ...config,
    group,
    published: true,
    publishedAt: serverTimestamp(),
  }, { merge: true })
}

export const getWelcomeMessage = async () => {
  try {
    const docSnap = await getDoc(doc(db, 'config', 'welcome-message'))
    if (docSnap.exists()) {
      return docSnap.data()
    }
    return {
      title: 'İnteraktif Video Araştırma Çalışması',
      subtitle: 'Hoş Geldiniz',
      description: ''
    }
  } catch (error) {
    throw new Error(`Hoş Geldiniz Mesajı yükleme başarısız: ${error.message}`)
  }
}

export const saveWelcomeMessage = async (message) => {
  try {
    await setDoc(doc(db, 'config', 'welcome-message'), {
      ...message,
      updatedAt: serverTimestamp(),
    }, { merge: true })
    return true
  } catch (error) {
    throw new Error(`Hoş Geldiniz Mesajı kaydetme başarısız: ${error.message}`)
  }
}
