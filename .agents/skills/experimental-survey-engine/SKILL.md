---
name: experimental-survey-engine
description: Deneysel psikoloji metodolojisi, demografik katmanlama (AB/C1), ardışık grup ataması (Kontrol/Deney), kota yönetimi ve Firestore anket/video veri akışı kılavuzu.
---

# Deneysel Anket ve Veri Akış Motoru (Experimental Survey Engine Skill)

Bu beceri, katılımcı kayıt sınıflandırması, ardışık dengeleme (quasi-randomization), dinamik Likert anketleri ve Firestore veri modeli yönetimi için kullanılır.

---

## 1. Veri Modeli ve Koleksiyon Yapısı (Firestore Schema)

```text
Firestore Root
├── users/ {uid}
│   ├── email: string
│   ├── fullName: string
│   ├── age: number
│   ├── education: string
│   ├── income: string
│   ├── type: 'AB' | 'C1'
│   ├── group: 'Kontrol' | 'Deney' | 'Admin'
│   ├── isApproved: boolean
│   ├── videoProgress: { currentStage, catCount, dogCount, finalResult, status }
│   └── survey: { answers, submittedAt, finalResult }
│
├── config/
│   ├── survey-tumu/       # Ortak Likert soruları ve genel ayarlar
│   ├── survey-kontrol/    # Kontrol grubu video akış ağacı
│   └── survey-deney/      # Deney grubu video akış ağacı
│
└── group_assignments/     # Ardışık grup dengeleme kayıtları
```

---

## 2. Temel Algoritmalar ve Yöntemler

### 2.1 Demografik Kategori Tespiti (AB / C1)
```javascript
const isHigherEducation = ['Lisans', 'Yüksek Lisans', 'Doktora'].includes(education)
const isHighIncome = ['60000-90000', '90000+'].includes(income)
const category = (isHigherEducation && isHighIncome) ? 'AB' : 'C1'
```

### 2.2 Ardışık Dengeleme (Quasi-Randomization)
```javascript
const lastGroup = await getLastRegisteredGroup(category)
const assignedGroup = lastGroup === 'Kontrol' ? 'Deney' : 'Kontrol'
```

---

## 3. Test ve Doğrulama Araçları

- **`npm run test:lastgroup`:** En son kayıtlı kullanıcı ve grup dağılımını doğrular.
- **`seedTestUsers()`:** Test ortamı için AB/C1 ve Kontrol/Deney simülasyon kullanıcıları üretir.
