import { onAuthStateChanged } from 'firebase/auth'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { auth } from '../config/firebase.js'
import { getUserData } from '../services/auth.service.js'

const AuthContext = createContext({
  currentUser: null,
  userData: null,
  loading: true,
  refreshUserData: async () => null,
})

// eslint-disable-next-line react-refresh/only-export-components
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
  const requestIdRef = useRef(0)

  const refreshUserData = useCallback(async (uidOverride) => {
    const targetUid = uidOverride || auth.currentUser?.uid
    if (!targetUid) {
      setUserData(null)
      return null
    }
    const reqId = ++requestIdRef.current
    try {
      const data = await getUserData(targetUid)
      if (reqId === requestIdRef.current) {
        setUserData(data)
      }
      return data
    } catch {
      if (reqId === requestIdRef.current) {
        setUserData(null)
      }
      return null
    }
  }, [])

  useEffect(() => {
    let isCancelled = false
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const reqId = ++requestIdRef.current
      setCurrentUser(user)

      if (user) {
        setLoading(true)
        try {
          const data = await getUserData(user.uid)
          if (!isCancelled && reqId === requestIdRef.current) {
            setUserData(data)
          }
        } catch {
          if (!isCancelled && reqId === requestIdRef.current) {
            setUserData(null)
          }
        }
      } else {
        setUserData(null)
      }

      if (!isCancelled && reqId === requestIdRef.current) {
        setLoading(false)
      }
    })

    return () => {
      isCancelled = true
      unsubscribe()
    }
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      userData,
      loading,
      refreshUserData,
    }),
    [currentUser, userData, loading, refreshUserData]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
