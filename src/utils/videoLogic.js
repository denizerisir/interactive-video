/**
 * Video karar menüsü tetikleme mantığı (saf fonksiyon).
 *
 * Modlar:
 * - 'progress': video ilerlemesi >= %75
 * - 'none': video ilerlemesi >= %99
 * - 'test' (varsayılan): oynatma süresi >= triggerTime (varsayılan 5 sn)
 */
export const shouldTriggerDecisionMenu = ({
  triggerMode = 'test',
  triggerTime = 5,
  currentTime = 0,
  duration = 0,
} = {}) => {
  const safeDuration = Number(duration)
  const safeCurrent = Number(currentTime)

  if (!Number.isFinite(safeDuration) || safeDuration <= 0) return false
  if (!Number.isFinite(safeCurrent) || safeCurrent < 0) return false

  if (triggerMode === 'progress') {
    return (safeCurrent / safeDuration) * 100 >= 75
  }

  if (triggerMode === 'none') {
    return (safeCurrent / safeDuration) * 100 >= 99
  }

  const threshold = Number(triggerTime)
  const effectiveThreshold = Number.isFinite(threshold) && threshold > 0 ? threshold : 5
  return safeCurrent >= effectiveThreshold
}
