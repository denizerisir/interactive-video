import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../config/firebase.js'

const ACTIVE_SURVEY_ID = 'current'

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
    console.error('Error recording choice:', error)
    throw new Error(`Seçim kaydedilemedi: ${error.message}`)
  }
}

export const resetUserProgress = async (userId) => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      choice: deleteField(),
      choice_1: deleteField(),
      choice_2: deleteField(),
      choice_3: deleteField(),
      choice_4: deleteField(),
      choice_5: deleteField(),
      choiceTimestamp: deleteField(),
      timestamp_1: deleteField(),
      timestamp_2: deleteField(),
      timestamp_3: deleteField(),
      timestamp_4: deleteField(),
      timestamp_5: deleteField(),
      survey: deleteField(),
      videoProgress: deleteField(),
    })
  } catch (error) {
    console.error('Error resetting progress:', error)
    throw new Error(`İlerleme sıfırlanamadı: ${error.message}`)
  }
}

export const getAllUsers = async () => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)

    return snapshot.docs.map((doc) => ({
      uid: doc.id,
      ...doc.data(),
    }))
  } catch (error) {
    console.error('Error fetching users:', error)
    throw new Error(`Kullanıcılar yüklenemedi: ${error.message}`)
  }
}

export const approveUser = async (userId) => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isApproved: true,
    })
  } catch (error) {
    console.error('Error approving user:', error)
    throw new Error(`Kullanıcı onaylanamadı: ${error.message}`)
  }
}

export const unapproveUser = async (userId) => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isApproved: false,
    })
  } catch (error) {
    console.error('Error unapproving user:', error)
    throw new Error(`Onay kaldırılırken hata: ${error.message}`)
  }
}

export const updateUser = async (userId, updateData) => {
  try {
    await updateDoc(doc(db, 'users', userId), updateData)
  } catch (error) {
    console.error('Error updating user:', error)
    throw new Error(`Kullanıcı güncellenemedi: ${error.message}`)
  }
}

export const getCategoryCount = async (category) => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)
    // Admin grubundaki kullanıcıları sayma
    const count = snapshot.docs.filter(doc => {
      const data = doc.data()
      return data.type === category && data.group !== 'Admin'
    }).length
    return count
  } catch (error) {
    console.error('Error getting category count:', error)
    throw new Error(`Kategori sayısı alınamadı: ${error.message}`)
  }
}

export const deleteTestUsers = async () => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)

    let deletedCount = 0
    for (const docSnap of snapshot.docs) {
      const data = docSnap.data()
      // @example.com ile biten emailleri sil
      if (data.email && data.email.endsWith('@example.com')) {
        await deleteDoc(doc(db, 'users', docSnap.id))
        deletedCount++
      }
    }

    return deletedCount
  } catch (error) {
    console.error('Error deleting test users:', error)
    throw new Error(`Test kullanıcıları silinemedi: ${error.message}`)
  }
}

export const saveSurveyResponse = async ({ surveyId = ACTIVE_SURVEY_ID, userId, response, userMeta = {} }) => {
  if (!userId) throw new Error('userId gerekli')
  try {
    // responses koleksiyonuna yaz
    await setDoc(doc(db, 'surveys', surveyId, 'responses', userId), {
      ...response,
      userRef: userId,
      userEmail: userMeta.email || null,
      userType: userMeta.type || null,
      submittedAt: serverTimestamp(),
    }, { merge: true })

    // kullanıcı dokümanına özet bırak
    await setDoc(doc(db, 'users', userId), {
      lastSurveyId: surveyId,
      surveySummary: {
        surveyId,
        submittedAt: serverTimestamp(),
      }
    }, { merge: true })
  } catch (error) {
    console.error('Error saving survey response:', error)
    throw new Error(`Anket kaydedilemedi: ${error.message}`)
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

    // Anket tamamlandığında tamamlanma tarihini ekle
    if (status === 'completed') {
      videoProgressData.completedAt = serverTimestamp()
    }

    await setDoc(doc(db, 'users', userId), {
      videoProgress: videoProgressData
    }, { merge: true })
  } catch (error) {
    console.error('Error saving video progress:', error)
    throw new Error(`Video ilerleme kaydedilemedi: ${error.message}`)
  }
}

export const getSurveyConfig = async () => {
  const snap = await getDoc(doc(db, 'config', 'survey'))
  if (!snap.exists()) return null
  return snap.data()
}

export const getSurveyResponses = async (surveyId = ACTIVE_SURVEY_ID) => {
  const responsesQuery = query(collection(db, 'surveys', surveyId, 'responses'))
  const snapshot = await getDocs(responsesQuery)
  return snapshot.docs.map((d) => ({ uid: d.id, ...d.data() }))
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
    console.error('Error migrating legacy surveys:', error)
    throw new Error(`Veri taşıma başarısız: ${error.message}`)
  }
}

export const saveSurveyConfig = async (config) => {
  await setDoc(doc(db, 'config', 'survey'), {
    ...config,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

export const publishSurveyConfig = async (config) => {
  await setDoc(doc(db, 'config', 'survey'), {
    ...config,
    published: true,
    publishedAt: serverTimestamp(),
  }, { merge: true })
}
