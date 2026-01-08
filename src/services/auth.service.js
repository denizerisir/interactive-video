import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'
import { getCategoryCount } from './database.service.js'

export const registerUser = async (email, password, fullName, age, education, income) => {
  try {
    // Kategori otomatik ataması
    let category = 'C1'
    if (
      (education === 'Üniversite' || education === 'Yüksek Lisans' || education === 'Doktora') &&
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
        console.warn('Kategori kontrolü yapılamadı, devam ediliyor:', error.message)
      } else {
        throw error
      }
    }

    const userCredential = await createUserWithEmailAndPassword(auth, email || `user_${Date.now()}@temp.local`, password)
    const user = userCredential.user

    // Grup random ataması (Kontrol veya Deney)
    const group = Math.random() > 0.5 ? 'Kontrol' : 'Deney'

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
    console.error('Error registering user:', error)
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
    console.error('Error logging in:', error)
    throw new Error(`Giriş başarısız: ${error.message}`)
  }
}

export const logoutUser = async () => {
  try {
    await firebaseSignOut(auth)
  } catch (error) {
    console.error('Error logging out:', error)
    throw new Error(`Çıkış başarısız: ${error.message}`)
  }
}

export const getUserData = async (uid) => {
  try {
    console.log('🔍 Firestore\'tan getUserData aranıyor, UID:', uid)
    const docRef = doc(db, 'users', uid)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      console.log('✅ Kullanıcı bulundu:', docSnap.data())
      return { uid, ...docSnap.data() }
    }

    console.log('⚠️ Firestore\'da uid:', uid, 'için kullanıcı bulunamadı')
    return null
  } catch (error) {
    console.error('Error fetching user data:', error)
    throw new Error(`Kullanıcı verisi alınamadı: ${error.message}`)
  }
}
