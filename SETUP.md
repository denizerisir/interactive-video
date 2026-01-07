# Interactive Video React - Kurulum Talimatları

## ✅ Proje Başarıyla Oluşturuldu!

Profesyonel bir React + Vite + TypeScript + Firebase projesi oluşturuldu.

## 📁 Proje Yapısı

```
interactive-video-react/
├── public/
│   └── videos/              # Video dosyaları buraya yerleştirilecek
├── src/
│   ├── components/          # React bileşenleri
│   │   ├── ProtectedRoute.tsx
│   │   └── VideoPlayer.tsx
│   ├── pages/              # Sayfa bileşenleri
│   │   ├── LoginPage.tsx
│   │   ├── Dashboard.tsx
│   │   └── AdminPanel.tsx
│   ├── contexts/           # React contexts
│   │   └── AuthContext.tsx
│   ├── hooks/              # Custom hooks
│   │   └── useSessionTimeout.ts
│   ├── services/           # Firebase servisleri
│   │   ├── auth.service.ts
│   │   └── database.service.ts
│   ├── config/             # Konfigürasyon
│   │   └── firebase.ts
│   ├── types/              # TypeScript tipleri
│   │   └── index.ts
│   ├── routes/             # Route tanımları
│   │   └── index.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env                    # Environment değişkenleri (GİTİGNORE'da)
├── .env.example            # Environment şablonu
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

## 🚀 Kurulum Adımları

### 1. Bağımlılıkları Yükleyin

```bash
cd interactive-video-react
npm install
```

### 2. Video Dosyalarını Kopyalayın

Eski projeden video dosyalarını kopyalayın:

```bash
# Windows PowerShell
Copy-Item -Path "..\interactive-video\src\videos\*" -Destination ".\public\videos\" -Force

# veya manuel olarak kopyalayın:
# interactive-video/src/videos/ klasöründeki tüm .mp4 dosyalarını
# interactive-video-react/public/videos/ klasörüne kopyalayın
```

Gerekli video dosyaları:
- `video-sky.mp4`
- `video-cat.mp4`
- `video-dog.mp4`
- `video-cat-2.mp4`
- `video-dog-2.mp4`

### 3. Environment Değişkenlerini Kontrol Edin

`.env` dosyası zaten Firebase bilgilerinizle oluşturuldu. Gerekirse düzenleyin.

### 4. Projeyi Çalıştırın

```bash
npm run dev
```

Tarayıcınızda http://localhost:5173 adresine gidin.

## 🎯 Özellikler

### ✅ Mevcut Özellikler
- Firebase Authentication (Email/Password)
- Kullanıcı rolleri (Admin, Student, Staff)
- Kullanıcı onay sistemi
- İnteraktif video oynatıcı
- 5 aşamalı seçim sistemi
- Session timeout (15 dakika)
- Admin paneli
- Kullanıcı raporlama
- Responsive tasarım
- Material Design 3 UI
- TypeScript tip güvenliği
- TailwindCSS styling
- Protected routes

### 🎨 Tasarım İyileştirmeleri
- Modern Material Design 3 color system
- Smooth transitions ve animations
- Glass morphism effects
- Dark theme
- Mobile-first responsive design

### 🔒 Güvenlik
- Firebase Authentication
- Protected routes
- Session timeout
- Role-based access control

## 📝 Kullanım

### Login/Register
1. `/login` sayfasında email ve şifre ile kayıt olun
2. Kullanıcı tipi seçin (Admin, Student, Staff)
3. Admin onayı bekleyin (Admin kullanıcılar otomatik onaylı değil)

### Video Deneyi
1. Giriş yaptıktan sonra dashboard'a yönlendirilirsiniz
2. "Başla" butonuna tıklayın
3. Her aşamada Kedi veya Köpek seçin
4. 5 aşama sonunda sonucunuzu görün
5. İstediğiniz zaman tekrar başlatabilirsiniz

### Admin Paneli
1. Admin kullanıcısı olarak giriş yapın
2. "Panel" butonuna tıklayın
3. Tüm kullanıcıları ve seçimlerini görün
4. Onay bekleyen kullanıcıları onaylayın

## 🛠️ Geliştirme

### Build
```bash
npm run build
```

### Preview
```bash
npm run preview
```

### Lint
```bash
npm run lint
```

## 📦 Kullanılan Teknolojiler

- **React 18** - UI Framework
- **TypeScript** - Type safety
- **Vite** - Build tool & dev server
- **React Router v6** - Routing
- **Firebase v10** - Authentication & Firestore
- **TailwindCSS v3** - Styling
- **Material Symbols** - Icons

## 🔄 Eski Projeden Farklar

### Avantajlar ✅
- Type safety (TypeScript)
- Component-based architecture
- Better state management
- Cleaner code organization
- Hot module replacement (HMR)
- Better development experience
- Production optimizations
- Modern build system

### Taşınan Özellikler
- ✅ Firebase Authentication
- ✅ User roles & approval
- ✅ Interactive video player
- ✅ Session timeout
- ✅ Admin panel
- ✅ Progress tracking
- ✅ Mobile warning

## 📚 Kod Örnekleri

### Yeni Component Ekleme
```tsx
// src/components/MyComponent.tsx
import { FC } from 'react'

interface MyComponentProps {
  title: string
}

const MyComponent: FC<MyComponentProps> = ({ title }) => {
  return <div className="p-4">{title}</div>
}

export default MyComponent
```

### Firebase Servis Kullanımı
```tsx
import { loginUser } from '@/services/auth.service'

const handleLogin = async () => {
  try {
    await loginUser(email, password)
    navigate('/')
  } catch (error) {
    console.error(error)
  }
}
```

### Auth Context Kullanımı
```tsx
import { useAuth } from '@/contexts/AuthContext'

const MyComponent = () => {
  const { currentUser, userData } = useAuth()

  return <div>{userData?.email}</div>
}
```

## 🐛 Sorun Giderme

### Port zaten kullanılıyor
```bash
# vite.config.ts'de port değiştirin
server: {
  port: 3000, // veya başka bir port
}
```

### Video dosyaları bulunamıyor
- `public/videos/` klasöründeki dosya isimlerini kontrol edin
- Dosyaların .mp4 formatında olduğundan emin olun

### Firebase bağlantı hatası
- `.env` dosyasındaki Firebase yapılandırmasını kontrol edin
- Firebase Console'dan API key'in doğru olduğunu kontrol edin

## � Netlify'de Yayınlama

### Adım 1: GitHub'a Push Edin

```bash
# Git repository'sini başlatın (eğer yoksa)
git init

# Remote repository'yi ekleyin
git remote add origin https://github.com/your-username/interactive-video-react.git

# Değişiklikleri commit edin
git add .
git commit -m "Initial commit"

# GitHub'a push edin
git branch -M main
git push -u origin main
```

### Adım 2: Netlify'e Bağlanın

1. [netlify.com](https://netlify.com) adresine gidin ve hesap oluşturun (veya giriş yapın)
2. "New site from Git" butonuna tıklayın
3. GitHub'ı seçin ve repository'nizi authorize edin
4. Repository'nizi seçin

### Adım 3: Build Ayarlarını Yapılandırın

Netlify otomatik olarak tespit etmelidir, fakat şu şekilde set olduğundan emin olun:

- **Build Command:** `npm run build`
- **Publish Directory:** `dist`
- **Node Version:** `18` veya daha yeni

### Adım 4: Environment Değişkenlerini Ekleyin

1. Netlify dashboard'da sitenize gidin
2. "Site Settings" → "Build & Deploy" → "Environment" bölümüne gidin
3. "Edit variables" butonuna tıklayın
4. Firebase environment değişkenlerini ekleyin (`.env` dosyanızdaki tüm değişkenleri):

```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Adım 5: Deploy Edin

1. "Deploy site" butonuna tıklayın
2. Netlify otomatik olarak build ve deploy işlemini başlatacak
3. Build log'larını izleyin
4. Deploy tamamlandıktan sonra sitiniz canlı olacak!

### Custom Domain Eklemek (Opsiyonel)

1. "Site Settings" → "Domain Management" → "Add custom domain"
2. Kendi domain'inizi ekleyin
3. DNS ayarlarını Netlify'nin talimatlarına göre yapılandırın

### Firebase Güvenlik Kuralları (Önemli!)

Netlify'de yayınlandıktan sonra, Firebase Console'da CORS ayarlarını güncellemeniz gerekebilir:

1. [Firebase Console](https://console.firebase.google.com) açın
2. Projenize gidin
3. "Realtime Database" veya "Firestore" → "Rules" sekmesine gidin
4. Gerekirse kuralları test edip yayınlayın

### Sorun Giderme

**Build hatası:**
- Konsoldaki hata mesajlarını okuyun
- Environment değişkenlerinin doğru olduğundan emin olun
- `.env` dosyasını kontrol edin

**Siteden Firebase'e erişilemiyor:**
- Browser console'daki CORS hatalarını kontrol edin
- Firebase Console'da domain'inizi whitelist'e ekleyin

**Canlı ortamda video yüklenmiyor:**
- `public/videos/` klasöründeki videolar Netlify'de de mevcut olmalıdır
- Video URL'lerinin doğru olduğundan emin olun

## 📞 Destek

Herhangi bir sorun yaşarsanız:
1. README.md dosyasını kontrol edin
2. TypeScript hatalarını kontrol edin
3. Console log'ları kontrol edin
4. Firebase Console'dan authentication ve firestore ayarlarını kontrol edin
5. Netlify deploy log'larını kontrol edin

## 🎉 Başarıyla Tamamlandı!

Projeniz kullanıma hazır! `npm run dev` komutu ile başlatabilirsiniz.
