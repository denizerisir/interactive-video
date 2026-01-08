import { createUserWithEmailAndPassword } from 'firebase/auth'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'

const testUsers = [
  // AB + Kontrol (5 kişi)
  {
    email: 'ab_kontrol_1@videodeney.com',
    fullName: 'Ahmet Yılmaz',
    age: 28,
    education: 'Üniversite',
    income: '60000-90000',
    type: 'AB',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'ab_kontrol_2@videodeney.com',
    fullName: 'Ayşe Kaya',
    age: 32,
    education: 'Yüksek Lisans',
    income: '90000+',
    type: 'AB',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'ab_kontrol_3@videodeney.com',
    fullName: 'Mehmet Demir',
    age: 35,
    education: 'Doktora',
    income: '90000+',
    type: 'AB',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'ab_kontrol_4@videodeney.com',
    fullName: 'Zeynep Şahin',
    age: 29,
    education: 'Üniversite',
    income: '60000-90000',
    type: 'AB',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'ab_kontrol_5@videodeney.com',
    fullName: 'Can Özdemir',
    age: 31,
    education: 'Yüksek Lisans',
    income: '90000+',
    type: 'AB',
    group: 'Kontrol',
    isApproved: true
  },

  // AB + Deney (5 kişi)
  {
    email: 'ab_deney_1@videodeney.com',
    fullName: 'Elif Yıldız',
    age: 27,
    education: 'Üniversite',
    income: '60000-90000',
    type: 'AB',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'ab_deney_2@videodeney.com',
    fullName: 'Burak Arslan',
    age: 33,
    education: 'Doktora',
    income: '90000+',
    type: 'AB',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'ab_deney_3@videodeney.com',
    fullName: 'Selin Aydın',
    age: 30,
    education: 'Yüksek Lisans',
    income: '60000-90000',
    type: 'AB',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'ab_deney_4@videodeney.com',
    fullName: 'Emre Çelik',
    age: 34,
    education: 'Üniversite',
    income: '90000+',
    type: 'AB',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'ab_deney_5@videodeney.com',
    fullName: 'Deniz Koç',
    age: 28,
    education: 'Doktora',
    income: '90000+',
    type: 'AB',
    group: 'Deney',
    isApproved: true
  },

  // C1 + Kontrol (5 kişi)
  {
    email: 'c1_kontrol_1@videodeney.com',
    fullName: 'Fatma Acar',
    age: 25,
    education: 'Lise',
    income: '0-30000',
    type: 'C1',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'c1_kontrol_2@videodeney.com',
    fullName: 'Hasan Kurt',
    age: 26,
    education: 'Ortaokul',
    income: '30000-60000',
    type: 'C1',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'c1_kontrol_3@videodeney.com',
    fullName: 'Merve Yüksel',
    age: 24,
    education: 'Lise',
    income: '30000-60000',
    type: 'C1',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'c1_kontrol_4@videodeney.com',
    fullName: 'Ali Karaca',
    age: 27,
    education: 'İlkokul',
    income: '0-30000',
    type: 'C1',
    group: 'Kontrol',
    isApproved: true
  },
  {
    email: 'c1_kontrol_5@videodeney.com',
    fullName: 'Ebru Polat',
    age: 23,
    education: 'Ortaokul',
    income: '30000-60000',
    type: 'C1',
    group: 'Kontrol',
    isApproved: true
  },

  // C1 + Deney (5 kişi)
  {
    email: 'c1_deney_1@videodeney.com',
    fullName: 'Mustafa Öztürk',
    age: 26,
    education: 'Lise',
    income: '0-30000',
    type: 'C1',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'c1_deney_2@videodeney.com',
    fullName: 'Gizem Aksoy',
    age: 25,
    education: 'Ortaokul',
    income: '30000-60000',
    type: 'C1',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'c1_deney_3@videodeney.com',
    fullName: 'Serkan Yavuz',
    age: 28,
    education: 'İlkokul',
    income: '0-30000',
    type: 'C1',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'c1_deney_4@videodeney.com',
    fullName: 'Pınar Erdem',
    age: 24,
    education: 'Lise',
    income: '30000-60000',
    type: 'C1',
    group: 'Deney',
    isApproved: true
  },
  {
    email: 'c1_deney_5@videodeney.com',
    fullName: 'Oğuz Toprak',
    age: 27,
    education: 'Ortaokul',
    income: '0-30000',
    type: 'C1',
    group: 'Deney',
    isApproved: true
  }
]

export const seedTestUsers = async () => {
  try {
    let successCount = 0
    let skipCount = 0

    for (const userData of testUsers) {
      try {
        // Firebase Authentication'a kullanıcı oluştur
        const userCredential = await createUserWithEmailAndPassword(auth, userData.email, 'test1234')
        const uid = userCredential.user.uid

        // Firestore'a kullanıcı kaydet
        await addDoc(collection(db, 'users'), {
          ...userData,
          password: 'test1234',
          uid,
          createdAt: serverTimestamp(),
        })

        successCount++
      } catch (error) {
        if (error.code === 'auth/email-already-exists') {
          skipCount++
        } else if (error.message.includes('email-already-in-use')) {
          skipCount++
        } else {
          throw error
        }
      }
    }

    return successCount

  } catch (error) {
    throw error
  }
}

// Bu scripti çalıştırmak için browser console'da:
// import { seedTestUsers } from './src/scripts/seedTestUsers.js'
// seedTestUsers()
// Not: Tüm test kullanıcıları @videodeney.com uzantılı email adreslerine sahiptir
// Şifre: test1234
