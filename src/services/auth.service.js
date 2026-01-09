import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'
import { getCategoryCount, getGroupCount, getLastRegisteredGroup } from './database.service.js'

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
      // Yetkilendirme hatası aldıysak, devam et (Firestore rules sorunu)
      if (!error.message.includes('kotası')) {
        // Kategori kontrolü yapılamadı
      } else {
        throw error
      }
    }

    // Grup atama mantığı: Random ama 50 kişi sınırını dikkate al
    let group = 'Kontrol'
    try {
      const kontrolCount = await getGroupCount(category, 'Kontrol')
      const deneyCount = await getGroupCount(category, 'Deney')

      // Her iki grup da dolmuşsa kayıt reddet
      if (kontrolCount >= 50 && deneyCount >= 50) {
        throw new Error(`${category} kategorisinin her iki grubu da dolmuştur (Kontrol: 50/50, Deney: 50/50). Lütfen daha sonra tekrar deneyin.`)
      }

      // Yeni kural: Eğer en son kayıt "Deney" ise bir sonraki mutlaka "Kontrol" olmalı (kapasite izin veriyorsa)
      try {
        const lastGroup = await getLastRegisteredGroup(category)

        if (lastGroup === 'Deney') {
          // Eğer son Deney ise, Kontrol'e atamaya çalış (kapasite izin veriyorsa)
          if (kontrolCount < 50) {
            group = 'Kontrol'
          } else if (deneyCount < 50) {
            group = 'Deney'
          }
        } else if (lastGroup === 'Kontrol') {
          // Eğer son Kontrol ise, Deney'e atamaya çalış (kapasite izin veriyorsa)
          if (deneyCount < 50) {
            group = 'Deney'
          } else if (kontrolCount < 50) {
            group = 'Kontrol'
          }
        } else {
          // lastGroup bilinmiyorsa normal kapasite kurallarına göre devam et
          if (kontrolCount >= 50 && deneyCount < 50) {
            group = 'Deney'
          } else if (deneyCount >= 50 && kontrolCount < 50) {
            group = 'Kontrol'
          } else if (kontrolCount < 50 && deneyCount < 50) {
            group = Math.random() > 0.5 ? 'Kontrol' : 'Deney'
          } else if (kontrolCount < 50) {
            group = 'Kontrol'
          } else {
            group = 'Deney'
          }
        }
      } catch (e) {
        // Eğer son kayıt bilgisi alınamazsa mevcut mantıkla devam et
        if (kontrolCount >= 50 && deneyCount < 50) {
          group = 'Deney'
        } else if (deneyCount >= 50 && kontrolCount < 50) {
          group = 'Kontrol'
        } else if (kontrolCount < 50 && deneyCount < 50) {
          group = Math.random() > 0.5 ? 'Kontrol' : 'Deney'
        } else if (kontrolCount < 50) {
          group = 'Kontrol'
        } else {
          group = 'Deney'
        }
      }
    } catch (error) {
      if (error.message.includes('dolmuştur')) {
        throw error
      }
      // Grup kontrolü yapılamadı, varsayılan Kontrol'le devam et
    }

    const userCredential = await createUserWithEmailAndPassword(auth, email || `user_${Date.now()}@temp.local`, password)
    const user = userCredential.user

    // Debug info to help diagnose group-assignment issues in production
    const assignmentDebug = {
      category,
      kontrolCount: typeof kontrolCount !== 'undefined' ? kontrolCount : null,
      deneyCount: typeof deneyCount !== 'undefined' ? deneyCount : null,
      lastGroup: typeof lastGroup !== 'undefined' ? lastGroup : null,
      chosenGroup: group,
      decidedAt: serverTimestamp(),
    }
    try {
      // write debug info into user doc for later inspection
      await setDoc(doc(db, 'users', user.uid), { assignmentDebug }, { merge: true })
    } catch (dbgErr) {
      // ignore debug write failures
      console.warn('Assignment debug write failed:', dbgErr.message)
    }

    // Tüm yeni kayıtlı kullanıcılar otomatik onaylı olur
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
      createdAt: serverTimestamp(),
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

      // Firebase auth ile giriş yap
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
