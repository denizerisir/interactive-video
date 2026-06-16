# İnteraktif Video React - Çalışma Mantığı ve Mimari Dokümanı

Bu doküman, projenin `develop` branch'indeki kod yapısını, temel mekanizmalarını, veri akışını ve modüllerin birbiriyle nasıl etkileşime girdiğini açıklamaktadır.

---

## 1. Genel Mimari, Teknoloji Yığını ve Bağımlılıklar

Proje, **React (v18)** + **Vite** + **TypeScript/JSX** tabanlı modern bir Single Page Application (SPA) mimarisine sahiptir. Sunucusuz (Serverless) yaklaşım benimsenmiş olup, geliştirme araçları, veritabanı ve sunum ortamı şu şekildedir:

- **Geliştirme Editörü (IDE):** Visual Studio Code (VS Code)
- **Sunum / Barındırma Ortamı (Deployment):** Netlify (Sürekli Entegrasyon / Dağıtım - CI/CD ile)
- **Veri Tabanı ve Kimlik Doğrulama (DB & Auth):** Firebase (Firestore NoSQL Database ve Firebase Authentication SDK v10+)
- **Tasarım / Stil:** TailwindCSS & Material Design 3 (Material Symbols simgeleriyle birlikte)
- **Güvenlik ve Oturum Yönetimi:** Custom Session Timeout Hook (15 dakika hareketsizlik takibi)

### Proje Bağımlılıkları (Dependencies - `package.json`):
- `firebase` (`^10.12.2`): Firestore veri tabanı ve kimlik doğrulama işlemleri için.
- `react` (`^18.3.1`): Bileşen tabanlı kullanıcı arayüzü geliştirme kütüphanesi.
- `react-dom` (`^18.3.1`): React bileşenlerinin web tarayıcısına render edilmesini sağlar.
- `react-router-dom` (`^6.23.1`): İstemci tarafı sayfa yönlendirmeleri ve rota koruması (`ProtectedRoute`).

### Geliştirme Bağımlılıkları (DevDependencies - `package.json`):
- `vite` (`^5.2.11`): Hızlı HMR (Hot Module Replacement) sunan modern derleyici ve yerel sunucu aracı.
- `typescript` (`^5.4.5`): Güvenli kodlama için statik tip kontrolü.
- `tailwindcss` (`^3.4.4`): Hızlı ve özelleştirilebilir arayüz tasarımı için CSS kütüphanesi.
- `postcss` (`^8.4.38`) & `autoprefixer` (`^10.4.19`): CSS dosyalarını optimize eden ve tarayıcı uyumluluğu ekleyen derleme araçları.
- `dotenv` (`^16.4.5`): `.env` ortam değişkenlerinin yüklenmesi ve yönetimi.
- `eslint` (`^8.57.0`): Statik kod analizi ve yazım kuralları denetleyicisi.
- `@vitejs/plugin-react` (`^4.3.1`): Vite altında React projelerini derleme eklentisi.
- `@types/react` (`^18.3.3`) & `@types/react-dom` (`^18.3.0`): React kütüphanesi için TypeScript tip tanımları.
- `@typescript-eslint/eslint-plugin` (`^7.13.0`) & `@typescript-eslint/parser` (`^7.13.0`): TypeScript uyumlu ESLint desteği.
- `eslint-plugin-react-hooks` (`^4.6.2`) & `eslint-plugin-react-refresh` (`^0.4.7`): React Hook kuralları ve hızlı yenileme (HMR) eklentileri.


---

## 2. Klasör Yapısı ve Dosya Rolleri

Projedeki kod organizasyonu modüler ve genişletilebilir bir yapıda tasarlanmıştır:

```text
src/
├── config/
│   └── firebase.js         # Firebase uygulamasını başlatma ve servis referansları (Auth, DB)
├── contexts/
│   └── AuthContext.jsx     # Kullanıcı oturum durumunun global takibi ve veri dağıtımı
├── services/
│   ├── auth.service.js     # Kayıt, giriş, çıkış ve kullanıcı grubu/kategorisi belirleme servisleri
│   └── database.service.js # Firestore okuma/yazma, anket/ilerleme kayıt, yapılandırma servisleri
├── hooks/
│   └── useSessionTimeout.js# Kullanıcı hareketsizliğini izleyen ve 15 dk sonunda çıkış yaptıran kanca
├── components/
│   ├── ProtectedRoute.jsx  # Sayfa erişim yetkilerini (kullanıcı/admin) kontrol eden koruyucu bileşen
│   ├── VideoPlayer.jsx     # Dallanmalı video oynatıcı, klavye kısayolları ve ilerleme yönetim bileşeni
│   ├── SurveyForm.jsx      # Dinamik anket yapısını form haline getiren ve yanıtları toplayan bileşen
│   ├── SurveyBuilder.jsx   # Admin panelindeki anket/video akış oluşturucu sürükle-bırak arayüzü
│   ├── WelcomeMessagePanel.jsx # Giriş ekranındaki hoş geldiniz metinlerini yöneten panel
│   └── ...                 # Diğer yardımcı admin ve arayüz bileşenleri
├── pages/
│   ├── LoginPage.jsx       # Giriş ve Kayıt formu (Demografik verilerle kayıt olma)
│   ├── Dashboard.jsx       # Kullanıcı ana sayfası (Deneye başlama ve ilerleme durum kartı)
│   ├── AdminPanel.jsx      # Yönetici konsolunun ana sayfası (Tab tabanlı geçiş yönetimi)
│   └── ThankYou.jsx        # Deney ve anket tamamlandığında gösterilen teşekkür sayfası
├── routes/
│   └── index.jsx           # Proje içi URL yönlendirme tanımları (Routes)
├── App.jsx                 # Kök bileşen (Tema geçişleri, Context/Router sağlayıcıları)
└── main.jsx                # React uygulamasının DOM'a bağlandığı giriş noktası
```

---

## 3. Temel Mekanizmalar

### 3.1. Kimlik Doğrulama ve Kayıt İşlemleri (`auth.service.js` & `AuthContext.jsx`)
Kullanıcı kayıt olurken e-posta/şifre bilgisinin yanında **Yaş, Eğitim Durumu ve Gelir Seviyesi** gibi demografik veriler de toplar. Bu veriler doğrultusunda sistem otomatik olarak şu işlemleri gerçekleştirir:

1. **Kategori Ataması (Type):** 
   - Eğer kullanıcının eğitim durumu *Lisans, Yüksek Lisans* veya *Doktora* ise ve gelir grubu *60000-90000* veya *90000+* ise kullanıcı **AB** kategorisine atanır.
   - Diğer tüm koşullarda kullanıcı **C1** kategorisine oranla atanır.
   - Her kategori için **100 kişilik kota** sınırı vardır (`getCategoryCount` ile kontrol edilir). Limit aşılırsa kayıt engellenir.

2. **Grup Ataması (Kontrol / Deney):**
   - Grupların (Kontrol ve Deney) sayıca eşit dağılmasını sağlamak için **alternatifli grup atama algoritması** kullanılır.
   - Kayıt esnasında `group_assignments` koleksiyonundaki en son kayda bakılır (`getLastRegisteredGroup`).
   - Eğer son kayıt `Kontrol` ise yeni kullanıcıya `Deney` grubu atanır. Tersiyse `Kontrol` atanır. İlk kullanıcı varsayılan olarak `Kontrol` grubuna dahil edilir.

3. **Oturum Takibi:**
   - `onAuthStateChanged` dinleyicisi ile Firebase Auth üzerindeki oturum durumu sürekli dinlenerek `AuthContext` üzerinden tüm uygulamaya yayılır.

---

### 3.2. İnteraktif Dallanmalı Video Oynatıcı (`VideoPlayer.jsx`)
Deneyin kalbi olan bu bileşen, kullanıcının izleme sürecini yönetir:

- **İlerleme Kaydı (Resume/Restart):**
  - Kullanıcı video izlerken hangi aşamada olduğu (`currentStage`), Kedi/Köpek seçim sayıları (`catCount`, `dogCount`) ve durum bilgisi (`in-progress`/`completed`) Firestore'a (`users/{uid}/videoProgress`) anlık kaydedilir.
  - Sayfa yenilendiğinde veya tekrar girildiğinde yarım kalan süreç tespit edilerek kullanıcıya *"Kaldığın Yerden Devam Et"* veya *"Baştan Başla"* seçeneği sunulur.

- **Dallanma Mantığı (Branching):**
  - Admin panelinde yapılandırılan videolarda her sahne için iki seçenek (örn. *Kedi* veya *Köpek*) tanımlanabilir.
  - Kullanıcı seçim yaptığında `nextVideo1` veya `nextVideo2` etiketlerine göre bir sonraki video hedeflenir ve oynatıcı bu kaynağı yükler (`playVideoByIndex`).
  - Statik modda ise basitçe modülo aritmetiğine göre kedi/köpek videoları sırayla döner.

- **Tetikleme Modları (Trigger Modes):**
  Seçeneklerin (dallanma butonlarının) ne zaman ekranda belireceğini belirleyen 3 mod vardır:
  1. **Test Modu (test):** Video başladıktan belirli bir süre sonra (varsayılan 5. saniye) seçenekler gösterilir ve video duraklatılır.
  2. **İlerleme Modu (progress):** Video ilerlemesi `%75` ve `%85` değerlerine ulaştığında tetiklenir.
  3. **Yok Modu (none):** Video tamamen bittiğinde (`%99` ve üzeri) seçenekler sunulur.

- **Klavye Kısayolları:**
  - `Space` (Boşluk): Videoyu oynatır/duraklatır.
  - `M` / `m`: Videoyu sessize alır veya sesi açar.

---

### 3.3. Dinamik Anket Sistemi (`SurveyForm.jsx`)
Video serisi tamamlandıktan sonra kullanıcılar otomatik olarak dinamik bir ankete yönlendirilir:

- Sorular ve form yapısı, Admin Panelinden oluşturulan `config/survey-tumu` verilerine dayanarak **çalışma zamanında dinamik olarak render edilir**.
- Desteklenen Soru Tipleri:
  - `text`: Kısa metin girişi.
  - `number`: Sayısal değer girişi.
  - `multitext`: Uzun metin / paragraf girişi.
  - `select` / `dropdown`: Açılır liste seçenekleri.
- Anket verileri gönderildiğinde, yanıtlar `surveys/current/responses/{userId}` konumuna kaydedilir. Aynı zamanda kullanıcının ana belgesine anketin çözüldüğüne dair özet bilgi (`surveySummary`) işlenir.

---

### 3.4. Yönetici Konsolu Yetenekleri (`AdminPanel.jsx` & Alt Bileşenler)
Yöneticiler için tasarlanmış özel kontrol arayüzüdür:

1. **Anket Oluşturucu (SurveyBuilder):** Yöneticiler her grup için ayrı ayrı video dallanmalarını düzenleyebilir, yeni video/anket kartları ekleyip bunları sürükle-bırak yöntemiyle sıralayabilir. Taslak kaydedebilir (`saveSurveyConfig`) ve yayına alabilir (`publishSurveyConfig`).
2. **Yanıtlar Paneli (SurveyResponsesPanel):** Katılımcıların verdiği tüm anket cevaplarını ve video tercihlerini listeler, detaylı analiz edilmesini sağlar.
3. **Kullanıcı Yönetimi (UserManagementPanel):** Kayıtlı kullanıcıların demografik verilerini, hangi grupta olduklarını, video tercihlerini ve anket durumlarını gösterir. Ayrıca kullanıcıları onaylama, onay kaldırma veya sistemden tamamen silme yetkisine sahiptir.
4. **Hoş Geldiniz Paneli (WelcomeMessagePanel):** Uygulama giriş sayfasında yer alan karşılama başlığını, alt başlığını ve açıklama metnini dinamik olarak değiştirmeye yarar.

---

## 4. Firestore Veri Modeli ve Koleksiyon Yapısı

Firestore NoSQL veritabanı yapısı şu koleksiyonlardan oluşmaktadır:

### `users` (Koleksiyon)
Her belge bir kullanıcının bilgilerini barındırır (Belge ID = User UID).
```json
{
  "email": "user@example.com",
  "fullName": "Ahmet Yılmaz",
  "age": "25",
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

### `group_assignments` (Koleksiyon)
Grup atama dengesini korumak için her yeni kayıtta eklenen kayıt geçmişi belgesidir.
```json
{
  "group": "Kontrol",
  "createdAt": "Timestamp"
}
```

### `config` (Koleksiyon)
Sistem genelindeki dinamik ayarları ve video akışlarını tutar.
- Belge: `welcome-message` -> Karşılama ekranı ayarları.
- Belge: `survey-tumu` -> Genel dinamik anket soruları listesi.
- Belge: `survey-kontrol` -> Kontrol grubuna özel video ve akış konfigürasyonu.
- Belge: `survey-deney` -> Deney grubuna özel video ve akış konfigürasyonu.

### `surveys/{surveyId}/responses` (Alt Koleksiyon)
Kullanıcıların tamamladığı anketlerin cevaplarını barındırır (Belge ID = User UID).
```json
{
  "answers": {
    "q_1": "Cevap metni",
    "q_2": "Seçilen Seçenek"
  },
  "surveyVersion": "Timestamp",
  "finalResult": "Kedi İnsanı",
  "userRef": "user_uid",
  "userEmail": "user@example.com",
  "userType": "AB",
  "submittedAt": "Timestamp"
}
```

---

## 5. Güvenlik ve Kurallar

- **ProtectedRoute:** Yetkisiz kullanıcıların `Dashboard` (`/`) veya `AdminPanel` (`/admin`) sayfalarına erişmesini engeller. Admin paneli için ayrıca `group === 'Admin'` kontrolü yapar.
- **useSessionTimeout:** Sayfada herhangi bir tıklama, tuş basımı veya mouse hareketi olmaksızın 15 dakika geçmesi durumunda oturumu kapatarak kullanıcıyı otomatik olarak giriş ekranına yönlendirir.
