import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { logoutUser } from '../services/auth.service.js'

const TIMEOUT_DURATION = 15 * 60 * 1000 // 15 minutes

export const useSessionTimeout = () => {
  const navigate = useNavigate()
  const timerRef = useRef(null)

  const resetTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    timerRef.current = setTimeout(async () => {
      try {
        await logoutUser()
        alert('Oturumunuz 15 dakika hareketsiz kaldığı için güvenlik nedeniyle sonlandırıldı.')
        navigate('/login')
      } catch (error) {
        console.error('Logout error:', error)
      }
    }, TIMEOUT_DURATION)
  }, [navigate])

  useEffect(() => {
    const events = ['click', 'mousemove', 'keypress', 'scroll', 'touchstart']

    events.forEach((event) => {
      document.addEventListener(event, resetTimer, { passive: true })
    })

    resetTimer()

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      events.forEach((event) => {
        document.removeEventListener(event, resetTimer)
      })
    }
  }, [resetTimer])
}
