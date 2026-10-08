# İnteraktif Video Araştırma Platformu UI/UX Standartları (Distraction-Free Video & Survey UX)

Bu doküman, deneysel video ve anket platformundaki görsel tasarım, bilişsel ergonomi ve kullanıcı deneyimi ilkelerini belirler.

---

## 1. Temel İlke: Bilişsel Yükü En Aza İndirme (Cognitive Load Reduction)

Bu platform bir pazarlama sitesi DEĞİL, akademik/bilimsel bir veri toplama aracıdır. Bu nedenle:
- **Dikkat Dağıtmayan Görsel Sadeliği:** Yanıp sönen efektler, anlamsız arka plan parçacıkları veya gereksiz görsel süslemeler kesinlikle kullanılmaz.
- **Nötr ve Profesyonel Renk Paleti:** Odak noktasını videoya ve soru metinlerine çeken derin koyu tonlar (`#090A0F`, `#12131A`, `#1A1C26`), mat yüzeyler ve yüksek kontrastlı okunaklı tipografi tercih edilir.
- **Sinematik Odaklanma:** Video izlenirken katılımcının dikkatinin dağılmaması için oynatıcı etrafındaki ikincil kontroller gizlenir veya arka plana itilir.

---

## 2. Video Arayüzü ve Karar Menüleri (Interactive Video Overlays)

1. **Seçim Butonları Ergonomisi:**
   - Karar anlarında beliren butonlar (`Kedi` / `Köpek` veya dinamik seçenekler), video sahnesini tamamen kapatmayan, şık ve yarı saydam (`backdrop-blur-md bg-black/60`) zeminler üzerinde yer almalıdır.
   - Butonlar belirgin, kolay okunabilir ve geniş tıklama alanına (`min-h-[48px]`, `px-6 py-3`) sahip olmalıdır.

2. **İlerleme Göstergeleri (Progress Indicators):**
   - Katılımcının nerede olduğunu açıkça gösteren mikro rozetler (`Video Aşama: 2 / 5`, `Anket: 1 / 3`) kullanılmalıdır.
   - İlerleme çubuğu (progress bar) video izlenirken zarif ve kesintisiz şekilde güncellenmelidir.

---

## 3. Dinamik Anket ve Likert Ölçekleri Tasarımı

1. **Ölçek Netliği:**
   - 1-5 veya 1-7 Likert ölçeklerinde dereceler açık ve anlaşılır olmalı (1: Kesinlikle Katılmıyorum -> 5: Kesinlikle Katılıyorum).
   - Mobilde ve masaüstünde butonlar birbirine girmeyecek esnek ızgarada (responsive grid) dizilmelidir.

2. **Doğrulama ve Hata Bildirimi:**
   - Cevapsız kalan sorular katılımcıyı rahatsız etmeden, ilgili sorunun kenarlık rengi (`border-rose-500/50`) ve kısa bir açıklama ile vurgulanmalıdır.
