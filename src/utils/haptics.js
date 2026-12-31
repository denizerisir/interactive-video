/**
 * Mobil cihazlar için güvenli dokunsal geri bildirim (haptic) yardımcısı.
 */
export const triggerHaptic = (pattern = 15) => {
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Haptics desteklenmiyor veya tarayıcı tarafından engellendi
    }
  }
}
