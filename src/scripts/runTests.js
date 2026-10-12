import assert from 'node:assert/strict'
import test from 'node:test'
import {
  determineUserCategory,
  getNextAlternatingGroup,
  isHighEducation,
  isHighIncome,
  normalizeVideoUrl,
  validateCohortQuota,
} from '../utils/demographics.js'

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
    assert.strictEqual(normalizeVideoUrl(''), '/videos/1.mp4')
    assert.strictEqual(normalizeVideoUrl(null, 1), '/videos/2.mp4')
    assert.strictEqual(normalizeVideoUrl('   ', 2), '/videos/3.mp4')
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
