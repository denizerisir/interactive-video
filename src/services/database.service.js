// Kullanıcıyı tamamen sil
import {
  collection, deleteDoc, deleteField, doc, getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore'
import { db } from '../config/firebase.js'
import mediaJSON from '../scripts/seedVideos.js'

export const deleteUser = async (userId) => {
  try {
    await deleteDoc(doc(db, 'users', userId))
  } catch (error) {
    throw new Error(`Kullanıcı silinemedi: ${error.message}`)
  }
}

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
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)
    // Admin grubundaki kullanıcıları sayma
    const count = snapshot.docs.filter(doc => {
      const data = doc.data()
      return data.type === category && data.group !== 'Admin'
    }).length
    return count
  } catch (error) {
    throw new Error(`Kategori sayısı alınamadı: ${error.message}`)
  }
}

export const getGroupCount = async (category, group) => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)
    const count = snapshot.docs.filter(doc => {
      const data = doc.data()
      return data.type === category && data.group === group
    }).length
    return count
  } catch (error) {
    throw new Error(`Grup sayısı alınamadı: ${error.message}`)
  }
}

// Verilen kategori için en son kaydın hangi gruba ait olduğunu döndürür (Kontrol / Deney)
export const getLastRegisteredGroup = async (category) => {
  try {
    // Avoid relying on Firestore ordering/indexes which may not exist in all projects.
    // Instead fetch users of the category and pick the one with the latest `createdAt`.
    const usersQuery = query(collection(db, 'users'), where('type', '==', category))
    const snapshot = await getDocs(usersQuery)
    if (snapshot.empty) return null

    let latestDoc = null
    let latestTs = 0

    snapshot.docs.forEach((docSnap) => {
      const data = docSnap.data()
      const ts = data?.createdAt?.toMillis ? data.createdAt.toMillis() : (data?.createdAt || 0)
      if (!latestDoc || ts > latestTs) {
        latestDoc = data
        latestTs = ts
      }
    })

    return (latestDoc && latestDoc.group) ? latestDoc.group : null
  } catch (error) {
    throw new Error(`Son kayıt grubuna ulaşılamadı: ${error.message}`)
  }
}

export const deleteTestUsers = async () => {
  try {
    const usersQuery = query(collection(db, 'users'))
    const snapshot = await getDocs(usersQuery)

    let deletedCount = 0
    let deletedFromAuthCount = 0

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data()
      // @videodeney.com ile biten emailleri sil
      if (data.email && data.email.endsWith('@videodeney.com')) {
        // Firestore'dan sil
        await deleteDoc(doc(db, 'users', docSnap.id))
        deletedCount++

        // Firebase Auth'tan da silebilmek için uid varsa, Admin SDK gerekir
        // Client-side'da direkt silemeyiz, ancak Firestore'da uid kaydettikten sonra
        // backend/admin script ile silebiliriz
        if (data.uid) {
          // Admin script ile Auth'tan silinebilir
        }
      }
    }

    return deletedCount
  } catch (error) {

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

    throw new Error(`Video ilerleme kaydedilemedi: ${error.message}`)
  }
}

// Grup bazında survey config yükle
export const getSurveyConfig = async (group = 'Tümü') => {
  const configId = group === 'Tümü' ? 'survey-tumu' : group === 'Kontrol' ? 'survey-kontrol' : 'survey-deney'
  const snap = await getDoc(doc(db, 'config', configId))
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

    throw new Error(`Veri taşıma başarısız: ${error.message}`)
  }
}

// Grup bazında survey config kaydet
export const saveSurveyConfig = async (config, group = 'Tümü') => {
  const configId = group === 'Tümü' ? 'survey-tumu' : group === 'Kontrol' ? 'survey-kontrol' : 'survey-deney'
  await setDoc(doc(db, 'config', configId), {
    ...config,
    group,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

// Grup bazında survey config yayınla
export const publishSurveyConfig = async (config, group = 'Tümü') => {
  const configId = group === 'Tümü' ? 'survey-tumu' : group === 'Kontrol' ? 'survey-kontrol' : 'survey-deney'
  await setDoc(doc(db, 'config', configId), {
    ...config,
    group,
    published: true,
    publishedAt: serverTimestamp(),
  }, { merge: true })
}

// Kontrol ve Deney grupları için örnek videoları seed et
export const seedVideosByGroup = async () => {
  try {
    // Helper: İlk cümleyi al
    const getFirstSentence = (text) => {
      const match = text.match(/^[^.!?]*[.!?]/);
      return match ? match[0] : text.split('\n')[0];
    };

    // TÜM videoları her iki gruba ekle
    const allVideos = mediaJSON.categories[0].videos;

    const kontrolVideos = allVideos.map((video, idx) => ({
      id: `kontrol_${idx + 1}`,
      label: video.title,
      url: video.sources[0],
      generalQuestion: getFirstSentence(video.description),
      question1: `Bu video hakkında: "${video.subtitle}"`,
      question2: 'Devam etmek istediğinize emin misiniz?',
      nextVideo1: idx < allVideos.length - 1 ? 'next' : 'end',
      nextVideo2: 'end',
      group: 'Kontrol'
    }));

    const deneyVideos = allVideos.map((video, idx) => ({
      id: `deney_${idx + 1}`,
      label: video.title,
      url: video.sources[0],
      generalQuestion: getFirstSentence(video.description),
      question1: `Bu video hakkında: "${video.subtitle}"`,
      question2: 'Devam etmek istediğinize emin misiniz?',
      nextVideo1: idx < allVideos.length - 1 ? 'next' : 'end',
      nextVideo2: 'end',
      group: 'Deney'
    }));

    // Kontrol grubu config'ini kaydet
    await setDoc(doc(db, 'config', 'survey-kontrol'), {
      group: 'Kontrol',
      videos: kontrolVideos,
      questions: [],
      published: false,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    // Deney grubu config'ini kaydet
    await setDoc(doc(db, 'config', 'survey-deney'), {
      group: 'Deney',
      videos: deneyVideos,
      questions: [],
      published: false,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return { kontrolVideos, deneyVideos };
  } catch (error) {
    throw new Error(`Video seed işlemi başarısız: ${error.message}`);
  }
}

// Kontrol ve Deney grupları videolarını sil
export const deleteVideosByGroup = async () => {
  try {
    // Kontrol grubu videolarını sil
    await setDoc(doc(db, 'config', 'survey-kontrol'), {
      group: 'Kontrol',
      videos: [],
      questions: [],
      published: false,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    // Deney grubu videolarını sil
    await setDoc(doc(db, 'config', 'survey-deney'), {
      group: 'Deney',
      videos: [],
      questions: [],
      published: false,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return true;
  } catch (error) {
    throw new Error(`Video silme işlemi başarısız: ${error.message}`);
  }
}

// Hoş Geldiniz Mesajı Yönetimi
export const getWelcomeMessage = async () => {
  try {
    const docSnap = await getDoc(doc(db, 'config', 'welcome-message'));
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return {
      title: 'İnteraktif Video',
      subtitle: 'Hoş Geldiniz',
      description: ''
    };
  } catch (error) {
    throw new Error(`Hoş Geldiniz Mesajı yükleme başarısız: ${error.message}`);
  }
}

export const saveWelcomeMessage = async (message) => {
  try {
    await setDoc(doc(db, 'config', 'welcome-message'), {
      ...message,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return true;
  } catch (error) {
    throw new Error(`Hoş Geldiniz Mesajı kaydetme başarısız: ${error.message}`);
  }
}
