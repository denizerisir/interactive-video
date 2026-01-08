# İnteraktif Video React

İnteraktif video deneyleri için Firebase kimlik doğrulaması ile profesyonel React + Vite uygulaması.

## Özellikler

- 🎬 Seçim temelli navigasyon ile interaktif video oynatıcı
- 🔐 Firebase kimlik doğrulaması (E-posta/Şifre)
- 👥 Kullanıcı rol yönetimi (Admin, Öğrenci, Personel)
- 📊 Kullanıcı yönetimi ve raporlar için admin paneli
- ⏱️ Oturumu kapat (15 dakika hareketsizlik)
- 📱 Mobil cihazlarla uyumlu tasarım
- 🎨 TailwindCSS ve Material Design 3 ile modern UI
- 💾 Firestore ile dinamik anket yönetimi
- 🎯 Yapılandırılabilir anket tetikleme modları (Test/İlerleme/Yok)
- 🔄 İlerleme takibi ve devam etme işlevi
- 🎤 Boşluk tuşu oynat/duraklat, M tuşu sessiz

## Teknoloji Yığını

- React 18 + JavaScript (JSX)
- Vite
- React Router v6
- Firebase SDK v10+ (Auth + Firestore)
- TailwindCSS
- Material Symbols İkonları

## Başlarken

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. `.env.example` dosyasını `.env` olarak kopyalayın ve Firebase kimlik bilgilerinizi yapılandırın:
```bash
cp .env.example .env
```

3. Geliştirme sunucusunu çalıştırın:
```bash
npm run dev
```

4. Üretim için oluşturun:
```bash
npm run build
```

5. Netlify'e dağıtın (ayrıntılı talimatlar için [SETUP.md](./SETUP.md) adresine bakın)

## Dağıtım

### Netlify'e Hızlı Dağıtım

```bash
# 1. GitHub'a yükleyin
git add .
git commit -m "Dağıtım için hazır"
git push origin main

# 2. netlify.com adresine gidin
# 3. "New site from Git" tıklayın
# 4. GitHub repository'nizi seçin
# 5. Netlify otomatik olarak build ayarlarını tespit eder:
#    - Build komutu: npm run build
#    - Yayınlama dizini: dist
# 6. .env dosyanızdaki ortam değişkenlerini ekleyin
# 7. Dağıt!
```

Adım adım ayrıntılı dağıtım talimatları için [SETUP.md - Netlify'de Yayınlama](./SETUP.md#-netlifyde-yayınlama) adresine bakın

## Proje Yapısı

```
src/
├── components/           # React bileşenleri
│   ├── VideoPlayer.jsx   # Ana video oynatıcı bileşeni
│   ├── SurveyForm.jsx    # Anket formu bileşeni
│   ├── ProtectedRoute.jsx
│   ├── ErrorBoundary.jsx
│   └── ...
├── pages/               # Sayfa bileşenleri
│   ├── LoginPage.jsx    # Giriş/Kayıt sayfası
│   ├── Dashboard.jsx    # Kullanıcı panosu
│   └── AdminPanel.jsx   # Admin paneli
├── contexts/            # React bağlamları
│   └── AuthContext.jsx  # Kimlik doğrulama bağlamı
├── hooks/               # Özel React hooks
│   └── useSessionTimeout.js
├── services/            # Firebase hizmetleri
│   ├── auth.service.js
│   └── database.service.js
├── config/              # Yapılandırma
│   └── firebase.js      # Firebase ayarları
├── routes/              # Rota tanımları
│   └── index.jsx
├── App.jsx
├── main.jsx
└── index.css
public/
├── videos/              # Video dosyaları
└── ...
```

## Ortam Değişkenleri

Firebase Console'dan alınan değerlerle `.env` dosyası oluşturun:

```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Temel Özellikler

### Dinamik Anket Yönetimi
- AdminPanel'den anketler oluşturun, düzenleyin ve yayınlayın
- Birden fazla soru türü desteği: Metin, ÇokluMetin, Seçim, Açılır, Sayı
- Videoları ve soruları yeniden sıralamak için sürükle ve bırak.

### Anket Tetikleme Modları
- **Test Modu**: Anket sabit süreden sonra gösterilir (varsayılan 5 saniye)
- **İlerleme Modu**: Anket %75 ve %85 video ilerlemesinde gösterilir
- **Yok Modu**: Anket %99 video tamamlandığında gösterilir

### Kullanıcı İlerleme Takibi
- Video ilerlemesini otomatik olarak kaydeder
- Devam etme işlevi - kullanıcılar kaldıkları yerden devam edebilir
- Anket tamamlama durumu takibi

### Video Kontrolleri
- **Boşluk tuşu**: Oynat/Duraklat
- **M tuşu**: Sessize Al/Aç (video oynatılırken)

## Klavye Kısayolları

| Tuş | İşlem |
|-----|-------|
| Boşluk | Video oynat/duraklat |
| M | Sesi aç/kapat |

## Belgeler

- [SETUP.md](./SETUP.md) - Ayrıntılı kurulum, yapılandırma ve dağıtım talimatları
- [Video Yapısı](./public/videos/README.md) - Video dosyası organizasyonu

## Kullanılabilir Komutlar

```bash
# Geliştirme
npm run dev          # Dev sunucusunu başlat

# Üretim
npm run build        # Üretim için oluştur
npm run preview      # Üretim yapısını önizle

# Yardımcı Programlar
npm run lint         # Hataları kontrol et (yapılandırılmışsa)
```

## Tarayıcı Desteği

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobil tarayıcılar (iOS Safari, Chrome Mobile)

## Lisans

MIT

## Destek

Kurulum ve dağıtım sorunları için [SETUP.md](./SETUP.md) adresine bakın
