import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { logoutUser } from '../services/auth.service.js'

const TIMEOUT_DURATION = 15 * 60 * 1000 // 15 minutes
const THROTTLE_INTERVAL = 1000 // 1 second

export const useSessionTimeout = () => {
  const navigate = useNavigate()
  const timerRef = useRef(null)
  const lastResetRef = useRef(0)

  const scheduleTimeout = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(async () => {
      try {
        await logoutUser()
      } catch {
        // Logout error absorbed; still redirect to login
      } finally {
        navigate('/login', { replace: true, state: { sessionExpired: true } })
      }
    }, TIMEOUT_DURATION)
  }, [navigate])

  const resetTimer = useCallback(() => {
    const now = Date.now()
    if (now - lastResetRef.current < THROTTLE_INTERVAL) return
    lastResetRef.current = now
    scheduleTimeout()
  }, [scheduleTimeout])

  useEffect(() => {
    const events = ['click', 'mousemove', 'keypress', 'scroll', 'touchstart']

    events.forEach((event) => {
      document.addEventListener(event, resetTimer, { passive: true })
    })

    lastResetRef.current = Date.now()
    scheduleTimeout()

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      events.forEach((event) => {
        document.removeEventListener(event, resetTimer)
      })
    }
  }, [resetTimer, scheduleTimeout])
}
