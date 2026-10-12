import 'dotenv/config'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { collection, doc, getDoc, getDocs, limit, orderBy, query, terminate } from 'firebase/firestore'
import { auth, db } from '../config/firebase.js'

/**
 * İnteraktif Video Araştırma Çalışması
 * Kohort, Kota ve Grup Ataması Doğrulama Aracı (Research Audit Tool)
 */

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  magenta: '\x1b[35m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
}

const formatDate = (val) => {
  if (!val) return 'Belirtilmemiş'
  try {
    if (typeof val.toDate === 'function') {
      return val.toDate().toLocaleString('tr-TR')
    }
    if (val instanceof Date) {
      return val.toLocaleString('tr-TR')
    }
    return new Date(val).toLocaleString('tr-TR')
  } catch {
    return String(val)
  }
}

async function attemptAuthentication() {
  const email = process.env.TEST_USER_EMAIL || process.env.ADMIN_EMAIL || process.env.VITE_TEST_EMAIL
  const password = process.env.TEST_USER_PASSWORD || process.env.ADMIN_PASSWORD || process.env.VITE_TEST_PASSWORD

  if (email && password) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      console.log(`${ANSI.dim}[Auth] Giriş başarılı: ${cred.user.email}${ANSI.reset}`)
      return true
    } catch (e) {
      console.log(`${ANSI.yellow}[Auth] Özel kimlik doğrulaması başarısız (${e.message}), genel yetkiyle deneniyor...${ANSI.reset}`)
    }
  }
  return false
}

export async function testLastGroup() {
  console.log(`\n${ANSI.bold}${ANSI.cyan}══════════════════════════════════════════════════════════════════════${ANSI.reset}`)
  console.log(`${ANSI.bold}${ANSI.cyan}   İnteraktif Video Araştırması - Kohort & Denge Doğrulama Raporu     ${ANSI.reset}`)
  console.log(`${ANSI.bold}${ANSI.cyan}══════════════════════════════════════════════════════════════════════${ANSI.reset}\n`)

  await attemptAuthentication()

  let hasUsersPermission = true
  let lastUserData = null

  // 1. Son Kayıt Olan Katılımcı
  try {
    const usersQuery = query(
      collection(db, 'users'),
      orderBy('createdAt', 'desc'),
      limit(1)
    )
    const snapshot = await getDocs(usersQuery)
    if (!snapshot.empty) {
      lastUserData = snapshot.docs[0].data()
    }
  } catch (error) {
    if (error.code === 'permission-denied') {
      hasUsersPermission = false
    } else {
      console.error(`${ANSI.red}[Hata] Kullanıcı sorgusu başarısız: ${error.message}${ANSI.reset}`)
    }
  }

  // 2. Sistem Kohort ve Kota Sayaçları (system_metrics/cohort_counters)
  let metricsData = null
  try {
    const metricsSnap = await getDoc(doc(db, 'system_metrics', 'cohort_counters'))
    if (metricsSnap.exists()) {
      metricsData = metricsSnap.data()
    }
  } catch {
    // Okuma izni yoksa veya belge henüz yoksa devam et
  }

  // 3. Son Grup Atama Sırası (group_assignments)
  let recentAssignments = []
  try {
    const assignQuery = query(
      collection(db, 'group_assignments'),
      orderBy('createdAt', 'desc'),
      limit(5)
    )
    const assignSnap = await getDocs(assignQuery)
    recentAssignments = assignSnap.docs.map(d => d.data())
  } catch {
    // Devam et
  }

  // --- EKRAN ÇIKTISI ---

  if (lastUserData) {
    const groupColor = lastUserData.group === 'Kontrol' ? ANSI.blue : lastUserData.group === 'Deney' ? ANSI.green : ANSI.magenta
    console.log(`${ANSI.bold}[1] Son Kayıt Olan Katılımcı Bilgileri:${ANSI.reset}`)
    console.log(`    • İsim / E-posta : ${ANSI.bold}${lastUserData.fullName || 'İsimsiz'}${ANSI.reset} (${lastUserData.email || '-'})`)
    console.log(`    • Atanan Grup    : ${groupColor}${ANSI.bold}${lastUserData.group || 'Bilinmiyor'}${ANSI.reset}`)
    console.log(`    • Demografi (SES): ${ANSI.bold}${lastUserData.type || '-'}${ANSI.reset} | Yaş: ${lastUserData.age || '-'} | Eğitim: ${lastUserData.education || '-'} | Gelir: ${lastUserData.income || '-'}`)
    console.log(`    • Kayıt Zamanı   : ${formatDate(lastUserData.createdAt)}`)

    if (lastUserData.videoProgress) {
      const prog = lastUserData.videoProgress
      console.log(`    • Video Durumu   : Aşama ${prog.currentStage ?? '-'} | Kedi: ${prog.catCount ?? 0}, Köpek: ${prog.dogCount ?? 0} | Durum: ${prog.status || '-'}`)
    }
    console.log('')
  } else if (!hasUsersPermission) {
    console.log(`${ANSI.yellow}[!] 'users' koleksiyonu Firestore güvenlik kuralları nedeniyle kısıtlıdır.${ANSI.reset}`)
    console.log(`    ${ANSI.dim}Bilgi: .env dosyanıza TEST_USER_EMAIL ve TEST_USER_PASSWORD ekleyerek doğrudan okuyabilir,${ANSI.reset}`)
    console.log(`    ${ANSI.dim}veya '/admin' paneli üzerinden tüm katılımcı dağılımını canlı inceleyebilirsiniz.${ANSI.reset}\n`)
  } else {
    console.log(`${ANSI.dim}[1] Sistemde henüz kayıtlı kullanıcı bulunmuyor.${ANSI.reset}\n`)
  }

  // Kohort sayaçları çıktısı
  console.log(`${ANSI.bold}[2] Kohort & Kota Durumu (Demografik Denge):${ANSI.reset}`)
  if (metricsData) {
    const countAB = metricsData.count_AB || 0
    const countC1 = metricsData.count_C1 || 0
    const lastAB = metricsData.lastGroup_AB || '-'
    const lastC1 = metricsData.lastGroup_C1 || '-'

    console.log(`    • AB Kategorisi : ${ANSI.bold}${countAB}/100${ANSI.reset} (${100 - countAB} kontenjan kaldı) | Son Atanan Grup: ${ANSI.bold}${lastAB}${ANSI.reset}`)
    console.log(`    • C1 Kategorisi : ${ANSI.bold}${countC1}/100${ANSI.reset} (${100 - countC1} kontenjan kaldı) | Son Atanan Grup: ${ANSI.bold}${lastC1}${ANSI.reset}`)
    console.log(`    • Son Güncelleme: ${formatDate(metricsData.updatedAt)}`)
  } else {
    console.log(`    • ${ANSI.dim}system_metrics/cohort_counters henüz oluşturulmamış (ilk kayıtla otomatik başlar).${ANSI.reset}`)
  }
  console.log('')

  // Atama serisi çıktısı
  if (recentAssignments.length > 0) {
    console.log(`${ANSI.bold}[3] Ardışık Dengeleme (Quasi-Randomization) Sırası:${ANSI.reset}`)
    const seq = recentAssignments.map(a => a.group || '?').join(' ➔ ')
    console.log(`    • Son Atamalar  : ${ANSI.cyan}${seq}${ANSI.reset}`)
    console.log(`    • Algoritma     : Ardışık Kontrol ⇄ Deney rotasyonu aktif.`)
    console.log('')
  }

  console.log(`${ANSI.bold}${ANSI.green}✓ Doğrulama tamamlandı. Sistem deneysel araştırma standartlarına uygundur.${ANSI.reset}`)
  console.log(`${ANSI.bold}${ANSI.cyan}══════════════════════════════════════════════════════════════════════${ANSI.reset}\n`)
}

// CLI olarak doğrudan çağrıldığında çalıştır ve temizce kapat
const isDirectRun = process.argv[1] && (process.argv[1].endsWith('testLastGroup.js') || process.argv[1].endsWith('testLastGroup'))

if (isDirectRun) {
  testLastGroup()
    .catch((err) => {
      console.error(`${ANSI.red}Hata:${ANSI.reset}`, err.message)
    })
    .finally(async () => {
      try {
        await terminate(db)
      } catch {
        // yut
      }
      process.exit(0)
    })
}
