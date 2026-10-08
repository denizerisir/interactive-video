---
name: interactive-video-dev
description: İnteraktif dallanmalı video oynatıcısı (VideoPlayer), HTML5 Video API yönetimi, video durum senkronizasyonu ve medya optimizasyonu için geliştirme kılavuzu.
---

# İnteraktif Video Geliştirme Kılavuzu (Interactive Video Development Skill)

Bu beceri, karar ağacı tabanlı dallanmalı video oynatıcı (`VideoPlayer.jsx`), HTML5 medya olayları (event listeners) ve hata dayanıklılığı mekanizmalarını yönetmek için kullanılır.

---

## 1. Temel Bileşen Yapısı ve Sorumluluklar

`VideoPlayer.jsx` bileşeni şu ana sorumlulukları üstlenir:
1. **Medya Yaşam Döngüsü (Media Lifecycle):** Video yükleme, metadata okuma (`loadedmetadata`), ilerleme izleme (`timeupdate`), sonlanma (`ended`).
2. **Güvenli Oynatma/Duraklatma (`safePlay` / `safePause`):** `AbortError` önleme ve promise kuyruğu yönetimi.
3. **URL Normalizasyonu ve Fallback:** Boş/geçersiz video kaynaklarında `normalizeVideoUrl` ile kesintisiz yedek video akışı.
4. **Dallanma Motoru (Branching Logic):** Kullanıcı seçimine göre bir sonraki sahneye geçiş (`nextVideo1`, `nextVideo2` veya sıra indeksi).
5. **Durum Sürekliliği (State Persistence):** Firestore'a `saveVideoProgress` ile anlık ilerleme kaydetme.

---

## 2. Standart İş Akışları ve Kalıplar

### 2.1 Güvenli Video Oynatma Kalıbı
```javascript
const playPromiseRef = useRef(null)

const safePlay = useCallback(async () => {
  const video = videoRef.current
  if (!video) return
  try {
    const p = video.play()
    if (p !== undefined) {
      playPromiseRef.current = p
      await p
      playPromiseRef.current = null
    }
  } catch (err) {
    playPromiseRef.current = null
    if (err.name !== 'AbortError') {
      console.warn('[VideoPlayer] Play error:', err?.message)
    }
  }
}, [])

const safePause = useCallback(async () => {
  const video = videoRef.current
  if (!video) return
  if (playPromiseRef.current) {
    try { await playPromiseRef.current } catch {}
  }
  try { video.pause() } catch (err) {}
}, [])
```

### 2.2 Güvenli URL Çözümleme
```javascript
const normalizeVideoUrl = (rawUrl, fallbackIndex = 0) => {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return FALLBACK_VIDEOS[Math.abs(fallbackIndex) % FALLBACK_VIDEOS.length]
  }
  const trimmed = rawUrl.trim()
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
    return trimmed
  }
  if (trimmed.startsWith('videos/')) {
    return `/${trimmed}`
  }
  return `/videos/${trimmed}`
}
```

---

## 3. Video Oynatıcı Kontrol Listesi (Checklist)

- [ ] Video etiketinde `onError` yakalayıcısı tanımlı mı?
- [ ] Oynatma ve duraklatma `safePlay` / `safePause` ile mi yapılıyor?
- [ ] Menü açıkken arka planda video oynatılmaya çalışılmıyor mu?
- [ ] Klavye kısayolları (Space, M) anket ekranında devre dışı bırakılıyor mu?
- [ ] Video bitiminde anket aşamasına sorunsuz geçiş yapılıyor mu?
