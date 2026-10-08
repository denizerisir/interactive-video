# Deneysel Metodoloji ve Veri Bütünlüğü Standartları (Experimental Methodology Rules)

Bu doküman, interaktif video araştırma platformundaki katılımcı gruplama, kota yönetimi, ardışık dengeleme (quasi-randomization) ve veri tabanı bütünlüğü kurallarını belirler.

---

## 1. Demografik Katmanlama ve Kota Motoru (Stratification Engine)

1. **Katılımcı Sınıflandırması (AB vs C1):**
   - Kayıt anında toplanan demografik verilere göre kural:
     - Eğitim = `Lisans`, `Yüksek Lisans` veya `Doktora` VE Gelir = `60000-90000` veya `90000+` ise kategori: **AB**
     - Aksi tüm kombinasyonlarda kategori: **C1**
   - Kategori ataması tarafsız bir algoritmayla yapılmalı, istemci tarafında katılımcının kategoriyi elle manipüle etmesine izin verilmemelidir.

2. **100 Kişilik Kota Sınırı:**
   - Her demografik katman için azami 100 onaylı katılımcı kotası uygulanır.
   - Kota dolduğunda yeni kayıtlar durdurulmalı veya araştırmacı onayına sevk edilmelidir (`isApproved: false`).

---

## 2. Ardışık Dengeleme ve Grup Ataması (Quasi-Randomization)

1. **Seçim Yanlılığının (Selection Bias) Önlenmesi:**
   - Katılımcılar doğrudan `Kontrol` veya `Deney` grubuna keyfi olarak atanamaz.
   - Sistem `group_assignments` koleksiyonundan ilgili kategorideki en son atanan grubu sorgular (`getLastRegisteredGroup`).
   - Son grup `Kontrol` ise yeni katılımcı `Deney`; son grup `Deney` ise yeni katılımcı `Kontrol` grubuna atanır.
   - Bu ardışık kural, her iki grubun eşit büyüklükte ve homojen dağılmasını garanti eder.

2. **Admin Kohortu Ayrımı:**
   - Yönetici kullanıcılar (`group: 'Admin'`) araştırma istatistiklerine ve kotalarına dahil edilmez.
   - Admin önizlemesinde araştırmacı `Kontrol` veya `Deney` gruplarını simüle edebilmelidir (`selectedGroup`).

---

## 3. İlerleme Sürekliliği ve Oturum Güvenliği (State Resilience)

1. **Kesintisiz İlerleme Kaydı (`videoProgress`):**
   - Her seçim yapıldığında katılımcının anlık durumu (`currentStage`, `catCount`, `dogCount`, `choice_X`, `timestamp_X`, `status: 'in-progress'`) Firestore'a atomik olarak yazılmalıdır.
   - Katılımcı tarayıcıyı kapatsa veya bağlantı kopsa bile, yeniden giriş yaptığında:
     - `status === 'in-progress'`: Kaldığı sahneden devam etme (`Resume`) veya sıfırlayıp baştan başlama (`Restart`) seçeneği sunulmalıdır.
     - `status === 'completed'`: Anket tamamlandıysa doğrudan teşekkür/sonuç ekranına yönlendirilmelidir.

2. **15 Dakika Oturum Zaman Aşımı (`useSessionTimeout`):**
   - Katılımcının ekran başında olmadığı durumlarda veri kirliliğini önlemek amacıyla 15 dakika hareketsizlik halinde oturum otomatik kapatılmalı ve katılımcı giriş ekranına yönlendirilmelidir.

---

## 4. Anket ve Likert Ölçeği Veri Tutarlılığı

1. **Soruların ve Videoların Bağımsızlığı:**
   - Videolar gruba özeldir (`survey-kontrol`, `survey-deney`).
   - Anket soruları ise standart ölçüm amacıyla tüm gruplar için ortaktır (`survey-tumu`).
   - `getSurveyConfig` çağrılarında video akışı seçilen gruptan, sorular ise her zaman `Tümü` kohortundan birleştirilerek (`mergedConfig`) sunulmalıdır.
