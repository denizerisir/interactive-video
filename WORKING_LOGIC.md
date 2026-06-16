# İnteraktif Video Tabanlı Deneysel Araç Platformu: Teknik Mimari ve Yöntembilimsel Uygulama Raporu

Bu doküman, deneysel psikoloji, davranışsal analiz veya kullanıcı deneyimi çalışmalarında kullanılmak üzere tasarlanmış interaktif video tabanlı veri toplama platformunun yazılım mimarisini, yöntembilimsel mekanizmalarını, veri akış süreçlerini ve veri tabanı ilişkilerini akademik standartlara uygun olarak açıklamaktadır.

---

## 1. Teknolojik Altyapı ve Geliştirme Ortamı (Technical Infrastructure)

Sistem, veri güvenliğini, ölçeklenebilirliği ve düşük gecikmeli veri akışını sağlamak amacıyla modern web teknolojileri ve bulut tabanlı sunucusuz (serverless) mimari üzerine inşa edilmiştir:

- **Geliştirme Editörü ve Entegre Ortam (IDE):** Visual Studio Code (VS Code) yazılım geliştirme ortamı kullanılarak kod standartları (linting, biçimlendirme) optimize edilmiştir.
- **Sunucu ve Dağıtım Altyapısı (Deployment & Hosting):** Uygulama, sürekli entegrasyon ve dağıtım (CI/CD) süreçlerini otomatikleştiren **Netlify** bulut platformunda barındırılmaktadır. Bu sayede sürüm kontrolleri ve canlı ortam güncellemeleri hatasız ve anlık olarak gerçekleştirilir.
- **Arayüz Teknolojileri:** **React (v18)** kütüphanesi temel alınarak bileşen tabanlı (component-based) bir mimari oluşturulmuştur. Derleme ve modül paketleme işlemleri için yüksek performanslı **Vite** aracı tercih edilmiştir.
- **Stil ve Görsel Tasarım:** Katılımcıların bilişsel yükünü azaltmak ve deney odaklanmasını artırmak amacıyla **TailwindCSS** ve Google'ın modern görsel tasarım dili olan **Material Design 3** (Material Symbols kütüphanesiyle birlikte) kullanılmıştır.
- **Veri Tabanı ve Kimlik Doğrulama Katmanı (DB & Auth Backend):** Google **Firebase** ekosistemine ait **Authentication** (katılımcı doğrulama) ve **Firestore** (NoSQL doküman tabanlı gerçek zamanlı veri tabanı) servisleri kullanılmıştır.

### Bağımlılıklar ve Sürümleri (Package Dependencies):
- `react` / `react-dom` (`^18.3.1`): Deklaratif arayüz yönetimi ve DOM güncellemeleri.
- `react-router-dom` (`^6.23.1`): Sayfalar arası geçiş ve korumalı yönlendirme (`ProtectedRoute`) protokolleri.
- `firebase` (`^10.12.2`): Bulut veritabanı iletişimi, oturum yönetimi ve sunucu tarafı şifreleme.
- `typescript` (`^5.4.5`): Derleme zamanı tip güvenliği ve hata analizi.
- `tailwindcss` (`^3.4.4`), `postcss` (`^8.4.38`), `autoprefixer` (`^10.4.19`): Uyumlu ve duyarlı (responsive) görsel arayüz yapılandırması.

---

## 2. Klasör Yapısı ve Bileşenlerin Rolleri

Platformun kod tabanı, modülerlik ve sürdürülebilirlik ilkelerine uygun olarak yapılandırılmıştır:

```text
src/
├── config/
│   └── firebase.js                 # Firebase altyapısı ile iletişimi kuran yapılandırma sınıfı
├── contexts/
│   └── AuthContext.jsx             # Katılımcının oturum durumunu yöneten global state sağlayıcı
├── services/
│   ├── auth.service.js             # Katılımcı kayıt, oturum açma, kapama ve otomatik grup belirleme servisleri
│   └── database.service.js         # Firestore veritabanı okuma, yazma, güncelleme ve göç (migration) işlemleri
├── hooks/
│   └── useSessionTimeout.js        # Katılımcı hareketsizliğini izleyen ve 15 dk sonunda oturumu kapatan denetleyici
├── components/
│   ├── ProtectedRoute.jsx          # Sayfalara erişim yetkilerini rol bazlı (Admin/Katılımcı) denetleyen filtre
│   ├── VideoPlayer.jsx             # Dallanmalı video oynatıcı, klavye kısayolları ve ilerleme yönetim ünitesi
│   ├── SurveyForm.jsx              # Dinamik ölçek/anket yapılarını arayüze döken veri toplama bileşeni
│   ├── SurveyBuilder.jsx           # Araştırmacı için sürükle-bırak video/anket tasarım arayüzü
│   ├── WelcomeMessagePanel.jsx     # Giriş sayfasındaki karşılama yönergelerini kontrol eden panel
│   └── ...                         # Yardımcı görsel ve işlevsel alt bileşenler
├── pages/
│   ├── LoginPage.jsx               # Katılımcı demografik veri kayıt ve sisteme giriş sayfası
│   ├── Dashboard.jsx               # Deney karşılama ekranı, yönergeler ve ilerleme durumu gösterge kartı
│   ├── AdminPanel.jsx              # Araştırmacı kontrol konsolunun ana kontrol arayüzü
│   └── ThankYou.jsx                # Deney başarıyla sonlandığında katılımcıya gösterilen kapanış sayfası
├── routes/
│   └── index.jsx                   # Proje içi URL yönlendirme şeması (Routing)
├── App.jsx                         # Uygulamanın kök bileşeni ve tema (Dark/Light mode) yöneticisi
└── main.jsx                        # React uygulamasının DOM ağacına bağlandığı giriş noktası
```

---

## 3. Temel Yöntembilimsel Mekanizmalar (Core Mechanisms)

### 3.1. Demografik Katılımcı Sınıflandırması ve Otomatik Grup Atama
Sistem, deneysel kontrolün ve örneklem dengesinin araştırmacı müdahalesi olmadan objektif olarak yürütülmesini sağlar:

1. **Katılımcı Sınıflandırması (Stratification / Type):** 
   - Kayıt esnasında toplanan demografik veriler (Yaş, Eğitim ve Gelir) sisteme girildiğinde, arka planda çalışan kural motoru katılımcıyı doğrudan **AB** veya **C1** sosyo-ekonomik katmanına (kategorisine) atar.
   - Eğitim düzeyi *Lisans, Yüksek Lisans* veya *Doktora* olan ve aylık geliri *60000-90000* ya da *90000+* olan bireyler **AB** kategorisine; bu şartları taşımayanlar ise **C1** kategorisine atanmaktadır.
   - Her bir demografik katman için **100 katılımcılık üst kota** sınırı konulmuş olup, kotanın dolması durumunda yeni veri girişi engellenerek örneklem hacmi sabit tutulur.

2. **Deneysel ve Kontrol Grubu Ataması (Allocation / Quasi-Randomization):**
   - Seçim yanlılığının (selection bias) önlenmesi amacıyla ardışık dengeleme algoritması uygulanır.
   - Yeni bir katılımcı kaydolduğunda, sistem `group_assignments` koleksiyonundaki en son atanan grubun değerini sorgular (`getLastRegisteredGroup`).
   - Eğer son kayıt `Kontrol` ise yeni katılımcı `Deney` grubuna; `Deney` ise `Kontrol` grubuna atanır. Örneklem başlangıcında ilk kayıt varsayılan olarak `Kontrol` grubuna atanmaktadır. Bu süreç grupların niceliksel olarak birebir eşit olmasını garanti eder.

---

### 3.2. Karar Ağacı Tabanlı İnteraktif Oynatıcı (`VideoPlayer.jsx`)
Katılımcıya sunulan uyaran akışı (stimulus presentation) ve bu uyarana verilen yanıtların kaydedilmesi süreci şu adımlardan oluşur:

- **Kesintisiz İlerleme ve Durum Takibi (Resume/Restart):**
  - Katılımcının izleme süreci boyunca bulunduğu sahne (`currentStage`), yaptığı seçimlerin sayısal dağılımı (`catCount`, `dogCount`) ve o anki durumu (`in-progress` / `completed`) gerçek zamanlı olarak Firestore'a işlenir.
  - Katılımcı tarayıcıyı kapatsa dahi, sisteme tekrar girdiğinde `videoProgress` verisi okunarak kaldığı aşamadan devam etmesi (`Resume`) ya da verisini sıfırlayıp baştan başlaması (`Restart`) seçeneği sunulur.

- **Dinamik Dallanma Protokolü (Branching Protocol):**
  - Araştırmacı tarafından tasarlanan video akışına göre, her sahne sonunda katılımcıya iki farklı yol (seçenek) sunulur. Katılımcının verdiği cevaba göre `nextVideo1` veya `nextVideo2` hedeflerine dallanma (branching) gerçekleştirilir ve oynatıcı ilgili video adresini yükler.

- **Uyaran Sunum Zamanlaması (Trigger Modes):**
  Araştırmacının bağımsız değişken sunum zamanlamasını kontrol edebilmesi için 3 farklı mod tasarlanmıştır:
  1. **Test Modu (test):** Seçenek butonları video başladıktan belirli bir süre sonra (varsayılan 5. saniye) ekranda belirir ve katılımcı seçim yapana kadar video askıya alınır (pause).
  2. **İlerleme Modu (progress):** Video ilerlemesi `%75` ve `%85` oranlarına ulaştığında butonlar tetiklenir.
  3. **Yok Modu (none):** Video tamamen izlendikten sonra (`%99` ve üzeri) seçenekler sunulur.

- **Klavye Kısayolları (Bilişsel Uyum):**
  - Oynatma/Duraklatma işlemleri için `Space` (Boşluk) tuşu, sessize alma işlemi için `M` tuşu atanarak katılımcının fare hareketleriyle odağının dağılması önlenmiştir.

---

### 3.3. Dinamik Veri Toplama Ölçeği (Dynamic Survey Instrument)
Video stimülasyon aşaması tamamlandığında, katılımcıların algı veya tutumlarını ölçmek üzere tasarlanan dinamik anket devreye girer:

- Ölçek soruları ve form yapısı sabit kodlanmamış, araştırmacının kontrol panelinden yayınladığı konfigürasyondan dinamik olarak oluşturulur.
- Desteklenen Soru Tipleri: `text` (kısa metin), `number` (sayısal değer), `multitext` (açık uçlu uzun cevaplar), `select` ve `dropdown` (çoktan seçmeli kategorik yanıtlar).
- Katılımcının ölçeğe verdiği yanıtlar doğrudan `surveys/{surveyId}/responses/{userId}` yolu altına kaydedilir ve katılımcı profiline anketin tamamlandığına dair zaman damgalı özet (`surveySummary`) bırakılır.

---

### 3.4. Araştırmacı Kontrol Konsolu (Yönetici Paneli)
Araştırmacının veri toplama sürecini izlemesi ve yönetmesini sağlayan modüldür:
- **Akış Tasarımcısı (SurveyBuilder):** Gruplara göre gösterilecek video dallanmalarını, tetikleme modlarını ve ölçek sorularını tasarlamaya, sürükle-bırak yöntemiyle uyaran sırasını değiştirmeye yarar.
- **Veri Analiz Paneli (SurveyResponsesPanel):** Katılımcıların anketlere verdiği cevapları ve video seçim kararlarını listeler ve dışa aktarıma hazır hale getirir.
- **Katılımcı Yönetim Paneli (UserManagementPanel):** Katılımcıların demografik niteliklerini, dahil edildikleri grupları, video tercihlerini ve onay durumlarını listeler; gerektiğinde hatalı girişleri silme yetkisi sunar.

---

## 4. NoSQL Veritabanı Modeli ve Veri Yapısı

Firestore veri tabanı ilişkisel olmayan (NoSQL), doküman ve alt koleksiyon yapısıyla tasarlanmıştır. Şema yapısı aşağıda özetlenmiştir:

### `users` Koleksiyonu (Katılımcı Belgesi)
```json
{
  "email": "katilimci@example.com",
  "fullName": "Katılımcı Adı Soyadı",
  "age": "28",
  "education": "Lisans",
  "income": "60000-90000",
  "type": "AB", 
  "group": "Deney",
  "isApproved": true,
  "createdAt": "Timestamp",
  "videoProgress": {
    "currentStage": 3,
    "catCount": 2,
    "dogCount": 1,
    "finalResult": "Kedi İnsanı",
    "status": "in-progress",
    "lastUpdated": "Timestamp"
  },
  "surveySummary": {
    "surveyId": "current",
    "submittedAt": "Timestamp"
  }
}
```

### `group_assignments` Koleksiyonu (Grup Atama Geçmişi)
Katılımcıların deney/kontrol gruplarına atanırken ardışıklığı sağlamak amacıyla kullanılan kayıt günlüğüdür.
```json
{
  "group": "Kontrol",
  "createdAt": "Timestamp"
}
```

### `config` Koleksiyonu (Deneysel Yapılandırma)
- `welcome-message` Belgesi: Giriş ve bilgilendirilmiş onam yönergelerini tutar.
- `survey-tumu` Belgesi: Deney sonrasında tüm gruplara sunulacak ortak ölçek sorularını içerir.
- `survey-kontrol` / `survey-deney` Belgeleri: Sırasıyla Kontrol ve Deney grupları için tanımlanmış video uyaranlarının URL adreslerini ve dallanma kararlarını barındırır.

---

## 5. Veri Güvenilirliği, Bilimsel Etik ve KVKK/GDPR Uyumu

Deneysel çalışmaların akademik geçerliliği ve etik kurallara uygunluğu açısından yazılım şu güvenlik katmanlarını uygulamaktadır:

- **Katılımcı Gizliliği ve Şifreleme:** Katılımcıların şifreleri Firebase Authentication altyapısı sayesinde sunucu tarafında endüstri standardı kriptografik algoritmalarla tuzlanarak (salted-hash) şifrelenir. Veritabanı yöneticisi dahil hiç kimse ham şifrelere erişemez.
- **Oturum Güvenliği (Katılımcı Değişimi Engeli):** `useSessionTimeout` mekanizması yardımıyla katılımcının 15 dakika boyunca ekranda hareketsiz kalması durumunda oturum kapatılır. Bu sayede katılımcının bilgisayar başından ayrılması durumunda başka bir bireyin onun yerine seçim yaparak veri kümesini kirletmesi (data contamination) önlenir.
- **Veri Kaybı Önleme ve Bütünlük:** Seçimler ve ilerleme bilgileri Firestore'a `{ merge: true }` parametresiyle kaydedilir. Katılımcının internet bağlantısının kopması veya tarayıcının beklenmedik şekilde kapanması durumunda hiçbir veri kaybı yaşanmaz; sistem kaldığı aşamadan devam eder.
- **Yetkisiz Erişim Kısıtı:** `ProtectedRoute` katmanı, katılımcıların araştırmacı konsoluna (`/admin`) erişmesini ve dışarıdan müdahaleleri engeller.

---

## 6. Deneysel Tasarım ve Metodolojik Yapı (Experimental Design)

- **Yarı Deneysel Tasarım (Quasi-Experimental Design):** Sosyo-ekonomik katmanlar (`AB` ve `C1`) bloklara bölünmüş (stratified blocks) ve her blok kendi içinde eşit sayıda Deney ve Kontrol grubuna ayrılmıştır.
- **Seçim Yanlılığının Önlenmesi (Selection Bias):** Gruplama atamaları ardışık eşleştirme prensibine göre sistem tarafından otomatik yapılır. Bu sayede araştırmacının veya katılımcının grubu seçme olasılığı ortadan kaldırılarak dışsal geçerlilik (external validity) artırılmıştır.

---

## 7. Katılımcı Deneyim Süreci ve Karar Akış Şeması (Participant Flowchart)

Aşağıdaki şemada bir katılımcının sisteme dahil oluşundan veri girişinin tamamlanıp deneyin sonlanmasına kadar olan süreç görselleştirilmiştir:

```mermaid
graph TD
    A[Katılımcı Kayıt Sayfası] --> B{Kategori Kontrolü<br>Eğitim & Gelir}
    B -- Şartlar Sağlanıyor --> C[AB Kategorisi]
    B -- Şartlar Sağlanmıyor --> D[C1 Kategorisi]
    C --> E{Kota Kontrolü<br>100 Kişi Sınırı}
    D --> E
    E -- Kota Dolu --> F[Kayıt Engellendi / Uyarı]
    E -- Kota Uygun --> G[Grup Atama Algoritması]
    G --> H{Son Kayıt Hangi Grup?}
    H -- Kontrol --> I[Deney Grubu Atandı]
    H -- Deney --> J[Kontrol Grubu Atandı]
    I --> K[Firebase Auth ve Firestore Kaydı]
    J --> K
    K --> L[Giriş / Hoş Geldiniz Ekranı]
    L --> M[İnteraktif Video Oynatıcı]
    M --> N{Tetikleme Modu Kontrolü}
    N -- Test / İlerleme / Yok --> O[Seçim Butonları Aktifleşir & Video Duraklar]
    O --> P{Katılımcı Seçimi}
    P -- Seçim 1 / Seçim 2 --> Q[Seçim & İlerleme Anlık Firestore'a Kaydedilir]
    Q --> R{5 Aşama Tamamlandı mı?}
    R -- Hayır --> M
    R -- Evet --> S[Dinamik Anket Formu]
    S --> T[Anket Yanıtları Firestore'a Gönderilir]
    T --> U[Teşekkür ve Kapanış Sayfası]
```
