# Antigravity Workspace Guidelines: İnteraktif Video Araştırma Platformu

Bu çalışma alanı, **İnteraktif Video Tabanlı Deneysel Veri Toplama ve Araştırma Platformu** kod tabanıdır. Projede geliştirme yaparken interaktif medya mühendisliği, deneysel metodoloji ve bilişsel ergonomi standartlarına tam uyum sağlanmalıdır.

---

## 1. Temel Mimari Prensipleri (Core Architectural Principles)

1. **Güvenli Medya Yaşam Döngüsü:**
   - HTML5 Video API'sinde `video.play()` / `video.pause()` yarış durumları (race-condition) ve `AbortError` istisnalarını önlemek için mutlaka `safePlay` ve `safePause` protokolü kullanılmalıdır.
   - Her video kaynağı `normalizeVideoUrl` ile doğrulanmalı, boş veya erişilemeyen kaynaklar için akıllı `fallback` mekanizması devrede tutulmalıdır.

2. **Deneysel Veri Bütünlüğü ve Dengeleme:**
   - Katılımcılar demografik sınıflandırma (AB / C1) ve ardışık dengeleme (Kontrol / Deney) algoritmalarına göre atanır.
   - İlerleme durumu (`videoProgress`) her seçimde atomik olarak kaydedilmeli; katılımcı yeniden bağlandığında kesintisiz `Resume` imkanı sunulmalıdır.

3. **Bilişsel Odak ve Sade UX:**
   - Dikkat dağıtan pazarlama şablonları, yapay zekâ gradyanları ve gereksiz görsel efektler yerine; sinematik, nötr ve profesyonel bir araştırma arayüzü sürdürülmelidir.

---

## 2. Çalışma Alanı Kuralları ve Becerileri (Workspace Rules & Skills)

- [İnteraktif Video Mimari Kuralları](file:///.agents/rules/interactive-video-architecture.md)
- [Deneysel Metodoloji ve Veri Bütünlüğü](file:///.agents/rules/experimental-methodology.md)
- [Dikkat Dağıtmayan Video ve Anket UX](file:///.agents/rules/distraction-free-video-ux.md)
- [İnteraktif Video Geliştirme Becerisi (Skill)](file:///.agents/skills/interactive-video-dev/SKILL.md)
- [Deneysel Anket ve Veri Akış Becerisi (Skill)](file:///.agents/skills/experimental-survey-engine/SKILL.md)
