import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'
import { assignUserCohortAtomic, checkCohortQuotaAvailable } from './database.service.js'
import { determineUserCategory } from '../utils/demographics.js'
export { determineUserCategory }

export const registerUser = async (email, password, fullName, age, education, income) => {
  let createdUser = null
  try {
    // Kategori otomatik ataması
    const category = determineUserCategory(education, income)
    const resolvedEmail = (email || '').trim() || `user_${Date.now()}@temp.local`

    // 1. Auth kaydından önce kota ön kontrolü (kota doluysa gereksiz Auth hesabı açılmaz)
    await checkCohortQuotaAvailable(category)

    // 2. Firebase Authentication kullanıcısını oluştur
    const userCredential = await createUserWithEmailAndPassword(auth, resolvedEmail, password)
    createdUser = userCredential.user

    // 3. Atomik kota ve grup ataması (yarış durumunda Auth kullanıcısını geri al)
    let cohortResult
    try {
      cohortResult = await assignUserCohortAtomic(category)
    } catch (cohortError) {
      await createdUser.delete().catch(() => {})
      throw cohortError
    }

    const group = cohortResult?.group || 'Kontrol'
    const now = Timestamp.now()

    // 4. group_assignments koleksiyonuna kategori ve userId ile kayıt ekle
    try {
      await setDoc(doc(collection(db, 'group_assignments')), {
        group,
        category,
        userId: createdUser.uid,
        createdAt: serverTimestamp(),
      })
    } catch (e) {
      console.error('[registerUser] group_assignments ekleme hatası:', e)
    }

    const assignmentDebug = {
      category,
      cohortResult: cohortResult || null,
      chosenGroup: group,
      decidedAt: now,
    }

    // 5. users/{uid} belgesini assignmentDebug dahil tek atomik yazmayla oluştur
    await setDoc(doc(db, 'users', createdUser.uid), {
      email: resolvedEmail,
      fullName,
      age,
      education,
      income,
      type: category,
      group,
      isApproved: true,
      assignmentDebug,
      createdAt: now,
    })

    return createdUser
  } catch (error) {
    throw new Error(`Kayıt başarısız: ${error.message}`)
  }
}

export const loginUser = async (emailOrName, password) => {
  try {
    let email = emailOrName

    // Eğer e-mail değilse Ad/Soyadla e-posta bul, her zaman Firebase Auth ile doğrula
    if (!emailOrName.includes('@')) {
      const q = query(collection(db, 'users'), where('fullName', '==', emailOrName))
      const querySnapshot = await getDocs(q)

      if (querySnapshot.empty) {
        throw new Error('Kullanıcı bulunamadı')
      }

      const userData = querySnapshot.docs[0].data()
      if (!userData?.email) {
        throw new Error('Kullanıcı e-posta bilgisi bulunamadı')
      }

      email = userData.email
    }

    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    return userCredential.user
  } catch (error) {
    throw new Error(`Giriş başarısız: ${error.message}`)
  }
}

export const logoutUser = async () => {
  try {
    await firebaseSignOut(auth)
  } catch (error) {
    throw new Error(`Çıkış başarısız: ${error.message}`)
  }
}

// Helper: Move Admin user(s) to the end of the array
export function moveAdminToEnd(users) {
  if (!Array.isArray(users)) return users
  const isAdminUser = (u) =>
    u.group === 'Admin' ||
    (u.type === 'AB' && (u.fullName?.toLowerCase() === 'admin' || u.email === 'test@test.com'))
  const admins = users.filter(isAdminUser)
  const others = users.filter((u) => !isAdminUser(u))
  return [...others, ...admins]
}

export const getUserData = async (uid) => {
  try {
    const docRef = doc(db, 'users', uid)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      return { uid, ...docSnap.data() }
    }

    return null
  } catch (error) {
    throw new Error(`Kullanıcı verisi alınamadı: ${error.message}`)
  }
}
