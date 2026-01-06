import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'

export const registerUser = async (email, password, type, group) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password)
    const user = userCredential.user

    await setDoc(doc(db, 'users', user.uid), {
      email,
      type,
      group: group || '',
      isApproved: false,
      createdAt: serverTimestamp(),
    })
  } catch (error) {
    console.error('Error registering user:', error)
    throw new Error(`Kayıt başarısız: ${error.message}`)
  }
}

export const loginUser = async (email, password) => {
  try {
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
    const docRef = doc(db, 'users', uid)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      return { uid, ...docSnap.data() }
    }

    return null
  } catch (error) {
    console.error('Error fetching user data:', error)
    throw new Error(`Kullanıcı verisi alınamadı: ${error.message}`)
  }
}
