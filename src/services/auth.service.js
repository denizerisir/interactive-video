import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { collection, doc, getDoc, getDocs, query, setDoc, Timestamp, where } from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'
import { getCategoryCount } from './database.service.js'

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

    // En basit grup atama: Son kayda bak, tersini ata
    let group = 'Kontrol';
    let lastGroup = null;
    // console.log('[DEBUG registerUser] getLastRegisteredGroup çağrılıyor...');
    try {
      const { getLastRegisteredGroup } = await import('./database.service.js');
      lastGroup = await getLastRegisteredGroup();
      // console.log('[DEBUG registerUser] getLastRegisteredGroup döndü:', lastGroup);
    } catch (e) {
      lastGroup = null;
      // console.log('[DEBUG registerUser] getLastRegisteredGroup hata:', e);
    }
    // console.log('[Grup Atama] Son grup:', lastGroup);
    if (lastGroup === 'Kontrol') {
      group = 'Deney';
    } else if (lastGroup === 'Deney') {
      group = 'Kontrol';
    } else {
      group = 'Kontrol'; // Hiç kayıt yoksa ilk kullanıcı Kontrol
    }
    // console.log('[Grup Atama] Atanacak grup:', group);

    const userCredential = await createUserWithEmailAndPassword(auth, email || `user_${Date.now()}@temp.local`, password)
    const user = userCredential.user

    // group_assignments koleksiyonuna da kayıt ekle
    try {
      const { setDoc, collection, serverTimestamp, doc } = await import('firebase/firestore');
      const { db } = await import('../config/firebase.js');
      await setDoc(doc(collection(db, 'group_assignments')), {
        group,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.error('[registerUser] group_assignments ekleme hatası:', e);
    }

    // Firestore Timestamp ile createdAt
    const now = Timestamp.now();

    // Debug info to help diagnose group-assignment issues in production
    const assignmentDebug = {
      category,
      lastGroup: typeof lastGroup !== 'undefined' ? lastGroup : null,
      chosenGroup: group,
      decidedAt: now,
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
      createdAt: now,
    })
    console.log('[Kullanıcı Kaydı] Eklendi:', {
      email: email || `user_${Date.now()}@temp.local`,
      group,
      createdAt: now
    });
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


// Helper: Move Admin user(s) to the end of the array
export function moveAdminToEnd(users) {
  if (!Array.isArray(users)) return users;
  const admins = users.filter(u => (u.type === 'AB' && (u.fullName?.toLowerCase() === 'admin' || u.email === 'test@test.com')));
  const others = users.filter(u => !admins.includes(u));
  return [...others, ...admins];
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
