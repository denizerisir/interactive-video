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

## 📞 Destek

Herhangi bir sorun yaşarsanız:
1. README.md dosyasını kontrol edin
2. TypeScript hatalarını kontrol edin
3. Console log'ları kontrol edin
4. Firebase Console'dan authentication ve firestore ayarlarını kontrol edin

## 🎉 Başarıyla Tamamlandı!

Projeniz kullanıma hazır! `npm run dev` komutu ile başlatabilirsiniz.
