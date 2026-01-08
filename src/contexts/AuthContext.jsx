import { onAuthStateChanged } from 'firebase/auth'
import { createContext, useContext, useEffect, useState } from 'react'
import { auth } from '../config/firebase.js'
import { getUserData } from '../services/auth.service.js'

const AuthContext = createContext({
  currentUser: null,
  userData: null,
  loading: true,
})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('🔐 Auth State Changed:', user?.email)
      setCurrentUser(user)

      if (user) {
        try {
          console.log('👤 getUserData çağrılıyor:', user.uid)
          const data = await getUserData(user.uid)
          console.log('✅ userData yüklendi:', data)
          setUserData(data)
        } catch (error) {
          console.error('❌ userData yükleme hatası:', error)
          setUserData(null)
        }
      } else {
        setUserData(null)
      }

      setLoading(false)
    })

    return unsubscribe
  }, [])

  const value = {
    currentUser,
    userData,
    loading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
