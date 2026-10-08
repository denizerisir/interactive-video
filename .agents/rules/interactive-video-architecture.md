# İnteraktif Video ve Medya Mimari Standartları (Interactive Video Engineering Rules)

Bu doküman, projede video oynatıcı, dallanmalı akış (branching logic) ve medya işleme süreçlerinde uyulması ZORUNLU olan mühendislik kurallarını belirler.

---

## 1. HTML5 Video API ve Asenkron Durum Yönetimi (Async Playback Lifecycle)

1. **`HTMLMediaElement.play()` Promise Yönetimi (Asla Çıplak `play()` Çağırma!):**
   - Tarayıcılarda `video.play()` asenkron bir `Promise` döndürür.
   - `video.play()` henüz çözülmeden `video.pause()` çağrılırsa tarayıcı `AbortError: The play() request was interrupted by a call to pause()` hatası üretir.
   - Projede oynatma ve duraklatma işlemleri MUTLAKA `safePlay()` ve `safePause()` gibi `playPromiseRef` kullanan korumalı fonksiyonlarla yönetilmelidir.
   - Olası `AbortError` istisnaları sessizce yakalanmalı ve kullanıcı deneyimi kesintiye uğratılmamalıdır.

2. **Yarış Durumlarının (Race Conditions) Önlenmesi:**
   - Seçim menüsü açıldığında (`showMenu: true`) video arka planda oynatılmaya zorlanmamalıdır.
   - Sayfa ilk açıldığında veya ilerlemeden devam edildiğinde (`handleResumeFromProgress`) menü gösterilecekse video sahnesi yüklenmeli fakat duraklatılmış (paused) durumda tutulmalıdır.

---

## 2. Video URL Çözümleme ve Güvenli Fallback Hiyerarşisi

1. **`normalizeVideoUrl` Zorunluluğu:**
   - Veritabanından gelen video adresleri her zaman güvenilir formatta olmayabilir (boş string, dosya adı, göreceli yol, blob veya geçersiz URL).
   - Video kaynağı atanmadan önce mutlaka `normalizeVideoUrl(url, stageIndex)` kontrolünden geçirilmelidir:
     - `http://` veya `https://`: Olduğu gibi kabul edilir.
     - `/videos/...` veya `/...`: Mutlak yol olarak kabul edilir.
     - Sadece dosya adı (`video-sky.mp4`): Başına `/videos/` eklenerek çözülür.
     - Boş, null veya tanımsız: `FALLBACK_VIDEOS` havuzundan sahne indeksine uygun yerel video atanır.

2. **Kaynak Hatası Yakalama (`onError` Listener):**
   - `<video>` elementi üzerinde mutlaka `onError` olay dinleyicisi bulunmalı; 404 veya desteklenmeyen format durumunda oynatıcının kararmasını önlemek için otomatik yerel fallback videoya geçilmeli ve durum loglanmalıdır.
   - Boş `src=""` ataması ASLA yapılmamalıdır (`NotSupportedError` üretir).

---

## 3. Dinamik Karar Ağacı ve Dallanma Mekanizması (Branching Logic)

1. **Aşama (Stage) İndeksleme Mantığı:**
   - Video aşamaları 0 tabanlı (0-indexed) veya 1 tabanlı gösterimle senkronize olmalıdır.
   - `currentStage === 0`: Giriş / İlk video aşaması.
   - `currentStage < videoStages`: Video izleme ve karar aşamaları.
   - `currentStage >= videoStages`: Video akışı sonu, anket aşamaları.
   - Kullanıcı `choice` yaptığında hedef video `nextVideo1` / `nextVideo2` etiketleri üzerinden aranır; eşleşme bulunamazsa sıradaki indeks `(newStage)` güvenli yedek olarak kullanılır.

2. **Tetikleme Modları (Trigger Modes):**
   - **`test` Modu:** Video başladıktan belirli bir süre sonra (varsayılan 5 sn) seçim menüsünü ekrana getirir ve videoyu duraklatır.
   - **`progress` Modu:** Video ilerleme yüzdesi `%75` veya `%85` seviyesine geldiğinde seçim menüsünü tetikler.
   - **`none` Modu:** Video tamamen tamamlandığında (`%99` ve üzeri) menüyü açar.
   - Katılımcı seçim yapana kadar video sonu (`ended`) event'i bir sonraki aşamaya otomatik atlamamalıdır (`choiceMade` kontrolü).

---

## 4. Kullanıcı Deneyimi ve Donanım Senkronizasyonu

1. **Klavye Kısayolları:**
   - Video izleme sırasında `Space` (Boşluk) tuşu oynat/duraklat, `M` tuşu ses aç/kapat işlevi görür.
   - Anket aşamasına geçildiğinde (`showSurvey: true`), metin alanlarına ve formlara müdahale etmemesi için global video klavye dinleyicileri derhal devre dışı bırakılmalıdır.

2. **Tam Ekran (Fullscreen) Uyum:**
   - Tam ekran moduna video elementinin kendisi değil, video ve menü katmanlarını kapsayan `containerRef` alınmalıdır. Böylece seçim menüleri tam ekranda da kesintisiz görünür.
