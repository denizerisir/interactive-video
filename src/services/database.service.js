import { collection, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../config/firebase.js'

export const recordChoice = async (userId, stage, choice, finalResult) => {
  try {
    const data = {
      [`choice_${stage}`]: choice,
      [`timestamp_${stage}`]: serverTimestamp(),
    }

    if (finalResult) {
      data.choice = finalResult
      data.choiceTimestamp = serverTimestamp()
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

export const saveSurveyData = async (userId, surveyData) => {
  try {
    await setDoc(doc(db, 'users', userId), {
      survey: {
        ...surveyData,
        submittedAt: serverTimestamp(),
      }
    }, { merge: true })
  } catch (error) {
    console.error('Error saving survey data:', error)
    throw new Error(`Anket kaydedilemedi: ${error.message}`)
  }
}

export const saveVideoProgress = async (userId, { currentStage, catCount, dogCount, finalResult, status }) => {
  try {
    await setDoc(doc(db, 'users', userId), {
      videoProgress: {
        currentStage,
        catCount,
        dogCount,
        finalResult,
        status, // 'in-progress', 'completed'
        lastUpdated: serverTimestamp(),
      }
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
