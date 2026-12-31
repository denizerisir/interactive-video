import assert from 'node:assert/strict'
import test from 'node:test'
import {
  determineUserCategory,
  generateParticipantEmail,
  getNextAlternatingGroup,
  isHighEducation,
  isHighIncome,
  normalizeVideoUrl,
  validateCohortQuota,
} from '../utils/demographics.js'
import { sanitizeHtml } from '../utils/sanitizeHtml.js'
import { buildSurveyCsv, escapeCsvCell } from '../utils/surveyExport.js'
import { shouldTriggerDecisionMenu } from '../utils/videoLogic.js'

/**
 * İnteraktif Video Araştırma Projesi - Otomatize Birim ve Mantık Testleri
 * Bağımlılık gerektirmeden doğrudan Node.js dahili test motoru ile çalışır.
 */

test('1. Demografik Katmanlama (Stratification: AB vs C1)', async (t) => {
  await t.test('Lisans ve 60.000-90.000 TL -> AB sınıfı atanmalıdır', () => {
    assert.strictEqual(determineUserCategory('Lisans', '60000-90000'), 'AB')
  })

  await t.test('Yüksek Lisans ve 90.000+ TL -> AB sınıfı atanmalıdır', () => {
    assert.strictEqual(determineUserCategory('Yüksek Lisans', '90000+'), 'AB')
  })

  await t.test('Doktora ve 90.000+ TL -> AB sınıfı atanmalıdır', () => {
    assert.strictEqual(determineUserCategory('Doktora', '90000+'), 'AB')
  })

  await t.test('Lisans mezunu ancak 30.000-60.000 TL gelir -> C1 atanmalıdır (Gelir şartı sağlanmadı)', () => {
    assert.strictEqual(determineUserCategory('Lisans', '30000-60000'), 'C1')
  })

  await t.test('Lise mezunu ve 90.000+ TL gelir -> C1 atanmalıdır (Eğitim şartı sağlanmadı)', () => {
    assert.strictEqual(determineUserCategory('Lise', '90000+'), 'C1')
  })

  await t.test('İlkokul / Ortaokul ve 0-30.000 TL gelir -> C1 atanmalıdır', () => {
    assert.strictEqual(determineUserCategory('Ortaokul', '0-30000'), 'C1')
  })

  await t.test('Tanımsız veya boş parametreler güvenle C1 sınıfına düşmelidir', () => {
    assert.strictEqual(determineUserCategory(null, null), 'C1')
    assert.strictEqual(determineUserCategory('', ''), 'C1')
    assert.strictEqual(determineUserCategory(undefined, undefined), 'C1')
  })

  await t.test('Eğitim ve gelir yardımcı fonksiyonları doğruluğu', () => {
    assert.strictEqual(isHighEducation('Lisans'), true)
    assert.strictEqual(isHighEducation('Ön Lisans'), false)
    assert.strictEqual(isHighIncome('90000+'), true)
    assert.strictEqual(isHighIncome('30000-60000'), false)
  })
})

test('2. Ardışık Dengeleme (Quasi-Randomization: Kontrol ⇄ Deney)', async (t) => {
  await t.test('Son atanan grup Kontrol ise sonraki grup Deney olmalıdır', () => {
    assert.strictEqual(getNextAlternatingGroup('Kontrol'), 'Deney')
  })

  await t.test('Son atanan grup Deney ise sonraki grup Kontrol olmalıdır', () => {
    assert.strictEqual(getNextAlternatingGroup('Deney'), 'Kontrol')
  })

  await t.test('İlk atamada (lastGroup = null) Kontrol grubu atanmalıdır', () => {
    assert.strictEqual(getNextAlternatingGroup(null), 'Kontrol')
  })

  await t.test('10 ardışık atama simülasyonunda eşit (5 Kontrol, 5 Deney) dağılım oluşmalıdır', () => {
    let current = null
    const history = []
    for (let i = 0; i < 10; i++) {
      current = getNextAlternatingGroup(current)
      history.push(current)
    }
    const kontrolCount = history.filter(g => g === 'Kontrol').length
    const deneyCount = history.filter(g => g === 'Deney').length
    assert.strictEqual(kontrolCount, 5)
    assert.strictEqual(deneyCount, 5)
  })
})

test('3. Kota ve Tavan Yönetimi (100 Katılımcı Sınırı)', async (t) => {
  await t.test('0 ile 99 arası katılımcı sayısı geçerli kabul edilmelidir', () => {
    assert.strictEqual(validateCohortQuota(0), true)
    assert.strictEqual(validateCohortQuota(98), true)
    assert.strictEqual(validateCohortQuota(99), true)
  })

  await t.test('100 veya üzeri katılımcı sayısında kota hatası fırlatılmalıdır', () => {
    assert.throws(() => validateCohortQuota(100), /kotası dolmuştur/)
    assert.throws(() => validateCohortQuota(101), /kotası dolmuştur/)
  })
})

test('4. Video URL Normalizasyonu ve Hata Toleransı', async (t) => {
  await t.test('Boş veya geçersiz URL durumunda güvenli fallback klibi dönmelidir', () => {
    assert.strictEqual(normalizeVideoUrl(''), '/videos/video-sky.mp4')
    assert.strictEqual(normalizeVideoUrl(null, 1), '/videos/video-cat.mp4')
    assert.strictEqual(normalizeVideoUrl('   ', 2), '/videos/video-dog.mp4')
  })

  await t.test('HTTPS ve HTTP tam linkler değiştirilmeden korunmalıdır', () => {
    assert.strictEqual(normalizeVideoUrl('https://res.cloudinary.com/demo/video.mp4'), 'https://res.cloudinary.com/demo/video.mp4')
    assert.strictEqual(normalizeVideoUrl('http://cdn.site.com/video.mp4'), 'http://cdn.site.com/video.mp4')
  })

  await t.test('Göreli video yolları mutlak /videos/ kök dizinine yönlendirilmelidir', () => {
    assert.strictEqual(normalizeVideoUrl('videos/intro.mp4'), '/videos/intro.mp4')
    assert.strictEqual(normalizeVideoUrl('intro.mp4'), '/videos/intro.mp4')
    assert.strictEqual(normalizeVideoUrl('/videos/stage1.mp4'), '/videos/stage1.mp4')
  })
})

test('5. Çevrimdışı (Offline) Kuyruk ve Veri Bütünlüğü Doğrulaması', async (t) => {
  const validateQueueItem = (item) => {
    if (!item.userId || !item.surveyId || !item.response) {
      throw new Error('Eksik alan: userId, surveyId ve response zorunludur')
    }
    return {
      ...item,
      queuedAt: item.queuedAt || new Date().toISOString(),
    }
  }

  await t.test('Geçerli bir offline anket verisi onaylanmalı ve kuyruk zaman damgası eklenmelidir', () => {
    const item = {
      surveyId: 'survey-tumu',
      userId: 'test_usr_123',
      response: { q1: 5, q2: 4 },
      userMeta: { email: 'test@videodeney.com' },
    }
    const validated = validateQueueItem(item)
    assert.strictEqual(validated.userId, 'test_usr_123')
    assert.strictEqual(validated.surveyId, 'survey-tumu')
    assert.ok(validated.queuedAt)
  })

  await t.test('userId eksik ise hata fırlatmalıdır', () => {
    assert.throws(() => validateQueueItem({ surveyId: 'survey-tumu', response: {} }), /Eksik alan/)
  })
})

test('6. Katılımcı E-posta Üretimi (Türkçe Karakter Transliterasyonu)', async (t) => {
  await t.test('Türkçe karakterler ASCII karşılıklarına dönüştürülmelidir', () => {
    assert.strictEqual(
      generateParticipantEmail('Çağrı Şahin', 'Lisans', '90000+'),
      'ab_cagrisahin@videodeney.com'
    )
    assert.strictEqual(
      generateParticipantEmail('Ömer Gökçen', 'Lise', '0-30000'),
      'c1_omergokcen@videodeney.com'
    )
    assert.strictEqual(
      generateParticipantEmail('Işıl Üstün', 'Doktora', '60000-90000'),
      'ab_isilustun@videodeney.com'
    )
  })

  await t.test('Boş veya yalnızca sembol içeren isimler boş string dönmelidir', () => {
    assert.strictEqual(generateParticipantEmail('', 'Lisans', '90000+'), '')
    assert.strictEqual(generateParticipantEmail('   !!!  ', 'Lise', '0-30000'), '')
  })
})

test('7. HTML Sanitization Güvenliği (XSS Koruması)', async (t) => {
  await t.test('Script, iframe ve inline event handler attribute\'ları temizlenmelidir', () => {
    const dirty = '<p onclick="alert(1)">Merhaba <b>Dünya</b></p><script>evil()</script><iframe src="https://x.y"></iframe>'
    const clean = sanitizeHtml(dirty)
    assert.strictEqual(clean.includes('<script'), false)
    assert.strictEqual(clean.includes('evil()'), false)
    assert.strictEqual(clean.includes('<iframe'), false)
    assert.strictEqual(clean.includes('onclick'), false)
    assert.ok(clean.includes('<p>Merhaba <b>Dünya</b></p>'))
  })

  await t.test('javascript: protokolü temizlenmeli, güvenli https linklere rel/target eklenmelidir', () => {
    const dirtyLink = '<a href="javascript:alert(1)">Tıkla</a>'
    assert.strictEqual(sanitizeHtml(dirtyLink).includes('javascript:'), false)

    const safeLink = '<a href="https://example.com" onmouseover="x()">Site</a>'
    const cleaned = sanitizeHtml(safeLink)
    assert.strictEqual(cleaned.includes('onmouseover'), false)
    assert.ok(cleaned.includes('href="https://example.com"'))
    assert.ok(cleaned.includes('rel="noopener noreferrer"'))
    assert.ok(cleaned.includes('target="_blank"'))
  })
})

test('8. Video Karar Menüsü Tetikleme Modları (test / progress / none)', async (t) => {
  await t.test('Geçersiz veya 0 süre durumunda tetikleme yapılmamalıdır', () => {
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'test', currentTime: 10, duration: 0 }), false)
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'progress', currentTime: 10, duration: NaN }), false)
  })

  await t.test('test modu triggerTime saniyesinde tetiklenmelidir', () => {
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'test', triggerTime: 5, currentTime: 4.9, duration: 60 }), false)
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'test', triggerTime: 5, currentTime: 5, duration: 60 }), true)
  })

  await t.test('progress modu %75 ve üzeri her noktada güvenilir şekilde tetiklenmelidir', () => {
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'progress', currentTime: 74, duration: 100 }), false)
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'progress', currentTime: 75, duration: 100 }), true)
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'progress', currentTime: 82, duration: 100 }), true)
  })

  await t.test('none modu %99 ve üzeri ilerlemede tetiklenmelidir', () => {
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'none', currentTime: 98, duration: 100 }), false)
    assert.strictEqual(shouldTriggerDecisionMenu({ triggerMode: 'none', currentTime: 99, duration: 100 }), true)
  })
})

test('9. CSV Dışa Aktarım Sütun Hizalama ve Kaçış Kuralları', async (t) => {
  await t.test('Virgül, tırnak ve satır sonları RFC 4180 uyumlu kaçırılmalıdır', () => {
    assert.strictEqual(escapeCsvCell('merhaba, "dünya"'), '"merhaba, ""dünya"""')
    assert.strictEqual(escapeCsvCell('satir1\nsatir2'), '"satir1\nsatir2"')
    assert.strictEqual(escapeCsvCell(null), '')
  })

  await t.test('Opsiyonel soru boş bırakıldığında sütun kayması olmamalıdır', () => {
    const commonQuestions = [
      { id: 'q1', label: 'Soru 1' },
      { id: 'q2', label: 'Soru 2' },
      { id: 'q3', label: 'Soru 3' },
    ]
    const usersMap = new Map([
      ['u1', { fullName: 'Ali', email: 'ali@test.com', group: 'Kontrol', type: 'AB', age: 30, education: 'Lisans', income: '90000+' }],
    ])
    const responses = [
      {
        userRef: 'u1',
        answers: { q1: 'Evet', q3: 'Harika' }, // q2 eksik
        videoChoices: { choice_1: 'Kedi' },
        finalResult: 'Kedi İnsanı',
      },
    ]
    const csv = buildSurveyCsv({
      responses,
      usersMap,
      commonQuestions,
      getVideosForGroup: () => [{ label: 'Giriş' }],
    })
    const lines = csv.split('\r\n')
    assert.strictEqual(lines.length, 2)
    const cols = lines[1].split(',')
    // 9 base + 3 soru + 2 video aşama sütunu = 14 sütun
    assert.strictEqual(cols.length, 14)
    assert.strictEqual(cols[9], 'Evet')
    assert.strictEqual(cols[10], '')
    assert.strictEqual(cols[11], 'Harika')
    assert.strictEqual(cols[12], 'Giriş')
    assert.strictEqual(cols[13], 'Kedi')
  })
})
