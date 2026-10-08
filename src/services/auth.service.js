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
import { getCategoryCount, getLastRegisteredGroup } from './database.service.js'

export const registerUser = async (email, password, fullName, age, education, income) => {
  try {
    // Kategori otomatik ataması
    let category = 'C1'
    if (
      (education === 'Lisans' || education === 'Yüksek Lisans' || education === 'Doktora') &&
      (income === '60000-90000' || income === '90000+')
    ) {
      category = 'AB'
    }

    // Kategori limitini kontrol et (100 kişi)
    try {
      const categoryCount = await getCategoryCount(category)
      if (categoryCount >= 100) {
        throw new Error(`${category} kategorisi için kayıt kotası dolmuştur (100/100). Lütfen daha sonra tekrar deneyin.`)
      }
    } catch (error) {
      if (error.message.includes('kotası')) {
        throw error
      }
    }

    // Grup atama: Son kayda bak, tersini ata
    let group = 'Kontrol'
    let lastGroup = null
    try {
      lastGroup = await getLastRegisteredGroup()
    } catch {
      lastGroup = null
    }

    if (lastGroup === 'Kontrol') {
      group = 'Deney'
    } else if (lastGroup === 'Deney') {
      group = 'Kontrol'
    } else {
      group = 'Kontrol' // İlk kullanıcı Kontrol
    }

    const userCredential = await createUserWithEmailAndPassword(auth, email || `user_${Date.now()}@temp.local`, password)
    const user = userCredential.user

    // group_assignments koleksiyonuna kayıt ekle
    try {
      await setDoc(doc(collection(db, 'group_assignments')), {
        group,
        createdAt: serverTimestamp(),
      })
    } catch (e) {
      console.error('[registerUser] group_assignments ekleme hatası:', e)
    }

    const now = Timestamp.now()

    const assignmentDebug = {
      category,
      lastGroup: typeof lastGroup !== 'undefined' ? lastGroup : null,
      chosenGroup: group,
      decidedAt: now,
    }
    try {
      await setDoc(doc(db, 'users', user.uid), { assignmentDebug }, { merge: true })
    } catch (dbgErr) {
      console.warn('Assignment debug write failed:', dbgErr.message)
    }

    const isApproved = true

    await setDoc(doc(db, 'users', user.uid), {
      email: email || `user_${Date.now()}@temp.local`,
      fullName,
      age,
      education,
      income,
      type: category,
      group,
      isApproved,
      createdAt: now,
    })
  } catch (error) {
    throw new Error(`Kayıt başarısız: ${error.message}`)
  }
}

export const loginUser = async (emailOrName, password) => {
  try {
    let email = emailOrName

    // Eğer e-mail değilse Ad/Soyadla arama yap
    if (!emailOrName.includes('@')) {
      const q = query(collection(db, 'users'), where('fullName', '==', emailOrName))
      const querySnapshot = await getDocs(q)

      if (querySnapshot.empty) {
        throw new Error('Kullanıcı bulunamadı')
      }

      const userData = querySnapshot.docs[0].data()

      // Test kullanıcıları için şifre kontrolü
      if (userData.password && userData.password === password) {
        return { uid: querySnapshot.docs[0].id, ...userData }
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
  const admins = users.filter(u => (u.type === 'AB' && (u.fullName?.toLowerCase() === 'admin' || u.email === 'test@test.com')))
  const others = users.filter(u => !admins.includes(u))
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
