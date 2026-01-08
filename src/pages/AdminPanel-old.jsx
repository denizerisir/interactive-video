import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { seedTestUsers } from '../scripts/seedTestUsers.js'
import { logoutUser } from '../services/auth.service.js'
import {
  approveUser,
  getAllUsers,
  getSurveyConfig,
  getSurveyResponses,
  publishSurveyConfig,
  saveSurveyConfig,
  unapproveUser,
  updateUser
} from '../services/database.service.js'

const AdminPanel = ({ toggleTheme, isDark }) => {
  const { userData } = useAuth()
  const navigate = useNavigate()

  const [users, setUsers] = useState([])
  const [responses, setResponses] = useState([])
  const [loading, setLoading] = useState(true)
  const [surveyConfig, setSurveyConfig] = useState(null)
  const [surveyDraft, setSurveyDraft] = useState({ videos: [], questions: [], published: false, triggerMode: 'test', triggerTime: 5 })
  const [showBuilder, setShowBuilder] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [draggedVideoIndex, setDraggedVideoIndex] = useState(null)
  const [activeMenu, setActiveMenu] = useState('survey') // 'survey', 'responses', 'users'
  const [activeTab, setActiveTab] = useState('responses') // 'responses' veya 'users'
  const [videoGroupTab, setVideoGroupTab] = useState('Tümü') // Video grup sekmesi: 'Tümü', 'Kontrol', 'Deney'

  // User filtering state
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedGroup, setSelectedGroup] = useState('all')

  // User editing state
  const [editingUserId, setEditingUserId] = useState(null)
  const [editFormData, setEditFormData] = useState({
    fullName: '',
    age: '',
    education: '',
    income: '',
    type: '',
    group: ''
  })

  const emptyVideo = { label: '', url: '', group: 'Tümü', generalQuestion: '', question1: '', nextVideo1: '', question2: '', nextVideo2: '' }
  const emptyQuestion = { id: '', label: '', type: 'text', options: '', required: true }
  const [videoForm, setVideoForm] = useState(emptyVideo)
  const [questionForm, setQuestionForm] = useState(emptyQuestion)
  const [editingVideoIndex, setEditingVideoIndex] = useState(null)
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null)

  const likertLabels = {
    '1': 'HİÇ KATILMIYORUM',
    '2': 'KATILMIYORUM',
    '3': 'KARARSIZIM',
    '4': 'KATILIYORUM',
    '5': 'TAMAMEN KATILIYORUM',
  }

  const mapLikert = (value) => {
    if (!value) return ''
    const key = String(value)
    return likertLabels[key] || value
  }

  const normalizeVideo = (v) => {
    if (!v) return emptyVideo
    return {
      label: v.label || '',
      url: v.url || '',
      group: v.group || 'Tümü',
      generalQuestion: v.generalQuestion || '',
      question1: v.question1 || '',
      nextVideo1: v.nextVideo1 || '',
      question2: v.question2 || '',
      nextVideo2: v.nextVideo2 || '',
    }
  }

  const loadVideosFromUrl = async () => {
    try {
      const response = await fetch('https://gist.githubusercontent.com/jsturgis/3b19447b304616f18657/raw/a8c1f60074542d28fa8da4fe58c3788610803a65/gistfile1.txt')
      const text = await response.text()

      // Extract JSON from JavaScript variable assignment (var mediaJ = {...})
      const jsonMatch = text.match(/var\s+\w+\s*=\s*(\{[\s\S]*\});?\s*$/)
      if (!jsonMatch) throw new Error('JSON yapısı bulunamadı')

      const data = JSON.parse(jsonMatch[1])

      const allVideos = []
      data.categories.forEach(cat => {
        if (Array.isArray(cat.videos)) {
          cat.videos.forEach(v => {
            // Description'ı 3'er kelimeye bölerek question1 ve question2 oluştur
            const desc = (v.description || '').replace(/\s+/g, ' ').trim()
            const words = desc.split(' ').filter(w => w.length > 0)

            // İlk 3 kelime
            const question1 = words.slice(0, 3).join(' ')

            // Ortadaki 3 kelime
            const midStart = Math.floor((words.length - 3) / 2)
            const question2 = words.slice(Math.max(3, midStart), Math.max(6, midStart + 3)).join(' ') || question1

            allVideos.push({
              label: v.title || '',
              url: (Array.isArray(v.sources) && v.sources[0]) || '',
              group: 'Tümü',
              generalQuestion: v.description || '',
              question1: question1,
              nextVideo1: '',
              question2: question2,
              nextVideo2: ''
            })
          })
        }
      })

      // Rastgele video bağlantıları ata (intro hariç)
      const videosToLink = allVideos.length > 1 ? allVideos.slice(1) : allVideos
      allVideos.forEach(video => {
        if (videosToLink.length > 0) {
          const randomIndex1 = Math.floor(Math.random() * videosToLink.length)
          video.nextVideo1 = videosToLink[randomIndex1].label

          const randomIndex2 = Math.floor(Math.random() * videosToLink.length)
          video.nextVideo2 = videosToLink[randomIndex2].label
        }
      })

      const firstVideo = surveyDraft.videos[0] || null
      const newVideos = firstVideo ? [firstVideo, ...allVideos] : allVideos

      setSurveyDraft(prev => ({ ...prev, videos: newVideos }))
      alert('Videolar başarıyla yüklendi. Taslak Kaydet veya Yayınla yapın.')
    } catch (error) {
      alert('Videolar yüklenirken hata: ' + error.message)
    }
  }

  const addVideo = () => {
    // Yeni video eklerken label ve url zorunlu, düzenlerken sadece label yeterli
    const isEditing = editingVideoIndex !== null
    if (!videoForm.label.trim()) return
    if (!isEditing && !videoForm.url.trim()) return

    const normalizedVideo = normalizeVideo(videoForm)

    if (editingVideoIndex !== null) {
      setSurveyDraft(prev => {
        const arr = [...prev.videos]
        arr[editingVideoIndex] = normalizedVideo
        return { ...prev, videos: arr }
      })
      setEditingVideoIndex(null)
    } else {
      setSurveyDraft(prev => ({ ...prev, videos: [...prev.videos, normalizedVideo] }))
    }
    setVideoForm(emptyVideo)
  }

  const removeVideo = (idx) => {
    setSurveyDraft(prev => ({ ...prev, videos: prev.videos.filter((_, i) => i !== idx) }))
    if (editingVideoIndex === idx) {
      setEditingVideoIndex(null)
      setVideoForm(emptyVideo)
    }
  }

  const moveVideo = (idx, direction) => {
    setSurveyDraft(prev => {
      const arr = [...prev.videos]
      const target = idx + direction
      if (target < 0 || target >= arr.length) return prev
      const temp = arr[idx]
      arr[idx] = arr[target]
      arr[target] = temp
      return { ...prev, videos: arr }
    })
  }

  const handleVideoDragStart = (idx) => {
    setDraggedVideoIndex(idx)
  }

  const handleVideoDragOver = (e) => {
    e.preventDefault()
  }

  const handleVideoDrop = (targetIdx) => {
    if (draggedVideoIndex === null || draggedVideoIndex === targetIdx) {
      setDraggedVideoIndex(null)
      return
    }
    setSurveyDraft(prev => {
      const arr = [...prev.videos]
      const dragged = arr[draggedVideoIndex]
      arr.splice(draggedVideoIndex, 1)
      arr.splice(targetIdx, 0, dragged)
      return { ...prev, videos: arr }
    })
    setDraggedVideoIndex(null)
  }

  const getQuestionIcon = (text) => {
    const lower = (text || '').toLowerCase()

    // Hayvanlar
    if (lower.includes('kedi')) return 'pets'
    if (lower.includes('köpek') || lower.includes('kopek') || lower.includes('dog') || lower.includes('avi')) return 'sound_detection_dog_barking'
    if (lower.includes('kuş') || lower.includes('bird')) return 'auto_awesome_motion'
    if (lower.includes('balık') || lower.includes('fish')) return 'water'
    if (lower.includes('hayvan') || lower.includes('animal')) return 'cruelty_free'

    // Görsel/Video
    if (lower.includes('blender') || lower.includes('modelleme') || lower.includes('3d')) return 'movie'
    if (lower.includes('film') || lower.includes('sinema') || lower.includes('video') || lower.includes('çekim') || lower.includes('kamera')) return 'theaters'
    if (lower.includes('resim') || lower.includes('image') || lower.includes('picture') || lower.includes('tasarım') || lower.includes('çizim')) return 'image'
    if (lower.includes('renk') || lower.includes('palet')) return 'palette'

    // Müzik/Ses
    if (lower.includes('müzik') || lower.includes('music') || lower.includes('şarkı') || lower.includes('melodi')) return 'music_note'
    if (lower.includes('gitar') || lower.includes('piyano') || lower.includes('enstrüman') || lower.includes('ritim')) return 'piano'
    if (lower.includes('ses') || lower.includes('podcast') || lower.includes('dinle') || lower.includes('audio')) return 'radio'

    // Eğitim/Bilgi
    if (lower.includes('kitap') || lower.includes('book') || lower.includes('okuma') || lower.includes('read') || lower.includes('kütüphane')) return 'library_books'
    if (lower.includes('öğren') || lower.includes('dersi') || lower.includes('ders') || lower.includes('eğitim') || lower.includes('sınıf')) return 'school'
    if (lower.includes('matematik') || lower.includes('sayı') || lower.includes('hesap') || lower.includes('formül')) return 'calculate'
    if (lower.includes('yazı') || lower.includes('metin') || lower.includes('belge') || lower.includes('paragraf')) return 'article'
    if (lower.includes('sözlük') || lower.includes('tanım') || lower.includes('anlam')) return 'dictionary'

    // Oyun/Eğlence
    if (lower.includes('oyun') || lower.includes('game') || lower.includes('play') || lower.includes('eğlence')) return 'sports_esports'
    if (lower.includes('jimnastik') || lower.includes('fitness') || lower.includes('spor') || lower.includes('antrenman') || lower.includes('egzersiz') || lower.includes('yoga')) return 'sports_soccer'
    if (lower.includes('baş') || lower.includes('buz') || lower.includes('kızak') || lower.includes('kayak')) return 'downhill_skiing'

    // Yemek/Pişirme
    if (lower.includes('yemek') || lower.includes('pişirme') || lower.includes('aşçılık') || lower.includes('tarif') || lower.includes('mutfak')) return 'restaurant'
    if (lower.includes('pasta') || lower.includes('kek') || lower.includes('tatlı') || lower.includes('pasta')) return 'cake'

    // Sağlık
    if (lower.includes('sağlık') || lower.includes('tıp') || lower.includes('doktor') || lower.includes('iyileşme') || lower.includes('tedavi')) return 'health_and_safety'
    if (lower.includes('kalp') || lower.includes('nabız')) return 'favorite'

    // Teknoloji
    if (lower.includes('bilgisayar') || lower.includes('kod') || lower.includes('yazılım') || lower.includes('program') || lower.includes('teknoloji')) return 'computer'
    if (lower.includes('telefon') || lower.includes('mobil') || lower.includes('uygulama')) return 'smartphone'
    if (lower.includes('robot') || lower.includes('yapay')) return 'smart_toy'

    // Doğa
    if (lower.includes('ağaç') || lower.includes('bitki') || lower.includes('çiçek') || lower.includes('yaprak')) return 'eco'
    if (lower.includes('güneş') || lower.includes('aya') || lower.includes('yıldız') || lower.includes('gök')) return 'light_mode'
    if (lower.includes('bulut') || lower.includes('yağmur') || lower.includes('hava') || lower.includes('rüzgar')) return 'cloud'
    if (lower.includes('su') || lower.includes('nehir') || lower.includes('deniz') || lower.includes('göl')) return 'water_drop'

    // Varsayılan
    return 'check_circle'
  }

  const addQuestion = () => {
    if (!questionForm.label.trim()) return
    const id = questionForm.id?.trim() || `q_${Date.now()}`
    const options = ['select', 'dropdown'].includes(questionForm.type)
      ? (questionForm.options || '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean)
      : []

    const question = {
      ...questionForm,
      id,
      options,
    }

    if (editingQuestionIndex !== null) {
      setSurveyDraft(prev => {
        const arr = [...prev.questions]
        arr[editingQuestionIndex] = question
        return { ...prev, questions: arr }
      })
      setEditingQuestionIndex(null)
    } else {
      setSurveyDraft(prev => ({ ...prev, questions: [...prev.questions, question] }))
    }

    setQuestionForm(emptyQuestion)
  }

  const removeQuestion = (idx) => {
    setSurveyDraft(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== idx) }))
    if (editingQuestionIndex === idx) {
      setEditingQuestionIndex(null)
      setQuestionForm(emptyQuestion)
    }
  }

  const moveQuestion = (idx, direction) => {
    setSurveyDraft(prev => {
      const arr = [...prev.questions]
      const target = idx + direction
      if (target < 0 || target >= arr.length) return prev
      const temp = arr[idx]
      arr[idx] = arr[target]
      arr[target] = temp
      return { ...prev, questions: arr }
    })
  }

  const handlePublish = async () => {
    try {
      const payload = {
        ...surveyDraft,
        triggerMode: surveyDraft.triggerMode || 'test',
        triggerTime: surveyDraft.triggerTime || 5,
        published: true
      }
      await publishSurveyConfig(payload)
      const config = await getSurveyConfig()
      setSurveyConfig(config)
      alert('Anket yayınlandı')
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  const handleSaveDraft = async () => {
    try {
      const payload = {
        ...surveyDraft,
        triggerMode: surveyDraft.triggerMode || 'test',
        triggerTime: surveyDraft.triggerTime || 5,
        published: false
      }
      await saveSurveyConfig(payload)
      const config = await getSurveyConfig()
      setSurveyConfig(config)
      alert('Taslak kaydedildi')
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  useSessionTimeout()

  const loadAllData = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [allUsers, config, resp] = await Promise.all([
        getAllUsers(),
        getSurveyConfig(),
        getSurveyResponses(),
      ])
      setUsers(allUsers || [])
      if (config) {
        setSurveyConfig(config)
        const normalizedVideos = Array.isArray(config.videos) ? config.videos.map(normalizeVideo) : []
        setSurveyDraft({
          videos: normalizedVideos,
          questions: config.questions || [],
          published: !!config.published,
          triggerMode: config.triggerMode || 'test',
          triggerTime: config.triggerTime || 5
        })
      }
      setResponses(resp || [])
    } catch (error) {
      console.error('Error loading data:', error)
      setLoadError(error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSeedTestUsers = async () => {
    if (!window.confirm('20 test kullanıcısı eklemek istediğinize emin misiniz?')) {
      return
    }

    setLoading(true)
    try {
      await seedTestUsers()
      alert('Test kullanıcıları başarıyla eklendi!')
      await loadAllData() // Listeyi yenile
    } catch (error) {
      console.error('Test kullanıcıları eklenirken hata:', error)
      alert('Hata: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteTestUsers = async () => {
    if (!window.confirm('@videodeney.com uzantılı tüm kullanıcıları silmek istediğinize emin misiniz?')) {
    }

    setLoading(true)
    try {
      const deletedCount = await deleteTestUsers()
      alert(`${deletedCount} test kullanıcısı silindi!`)
      await loadAllData() // Listeyi yenile
    } catch (error) {
      console.error('Test kullanıcıları silinirken hata:', error)
      alert('Hata: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAllData()
  }, [loadAllData])

  const handleToggleApprove = useCallback(async (userId, isApproved) => {
    const confirmMsg = isApproved ? 'Onayı kaldırmak istiyor musunuz?' : 'Kullanıcıyı onaylıyor musunuz?'
    if (!confirm(confirmMsg)) return

    try {
      if (isApproved) {
        await unapproveUser(userId)
      } else {
        await approveUser(userId)
      }
      await loadAllData()
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }, [loadAllData])

  const handleLogout = useCallback(async () => {
    try {
      await logoutUser()
      navigate('/login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }, [navigate])

  const exportToExcel = useCallback(() => {
    // CSV formatında export (Excel tarafından açılabilir)
    const isDynamicSurvey = !!(surveyConfig?.questions?.length)
    const videoColumns = surveyConfig?.videos?.length
      ? surveyConfig.videos.map((v, idx) => ({ id: `choice_${idx + 1}`, label: v.label || `Video ${idx + 1}` }))
      : [1, 2, 3, 4, 5].map((n) => ({ id: `choice_${n}`, label: `Video Seçim ${n}` }))

    const questionColumns = surveyConfig?.questions?.length
      ? surveyConfig.questions
      : [
        { id: 'likert1', label: 'Soru 1' },
        { id: 'likert2', label: 'Soru 2' },
        { id: 'likert3', label: 'Soru 3' },
        { id: 'likert4', label: 'Soru 4' },
        { id: 'likert5', label: 'Soru 5' },
      ]

    const userMap = new Map(users.map((u) => [u.uid, u]))

    const headers = [
      'E-posta',
      'Kullanıcı Tipi',
      'Grup',
      'Onay Durumu',
      ...videoColumns.map((v) => v.label),
      'Video Sonucu',
      ...(isDynamicSurvey ? [] : ['Ad Soyad', 'Yaş', 'Eğitim Durumu', 'Gelir Düzeyi']),
      ...questionColumns.map((q) => q.label || q.id || 'Soru'),
      ...(isDynamicSurvey ? [] : ['Açık Uçlu Soru 1', 'Açık Uçlu Soru 2', 'Açık Uçlu Soru 3']),
      'Kayıt Tarihi'
    ]

    const rows = responses.map((resp) => {
      const user = userMap.get(resp.userRef || resp.uid) || {}
      const answers = resp.answers || user.survey?.answers || user.survey || {}

      const getAnswer = (q) => {
        if (answers && q.id) {
          return answers[q.id] || ''
        }
        if (q.id === 'likert1') return mapLikert(answers?.likert1)
        if (q.id === 'likert2') return mapLikert(answers?.likert2)
        if (q.id === 'likert3') return mapLikert(answers?.likert3)
        if (q.id === 'likert4') return mapLikert(answers?.likert4)
        if (q.id === 'likert5') return mapLikert(answers?.likert5)
        return ''
      }

      return [
        resp.userEmail || user.email || '',
        resp.userType || user.type || '',
        user.group || '',
        user.isApproved ? 'Onaylı' : 'Bekliyor',
        ...videoColumns.map((v) => user[v.id] || ''),
        user.choice || resp.finalResult || '',
        ...(isDynamicSurvey ? [] : [
          answers?.name || '',
          answers?.age || '',
          answers?.education || '',
          answers?.income || '',
        ]),
        ...questionColumns.map((q) => getAnswer(q)),
        ...(isDynamicSurvey ? [] : [
          answers?.openQuestion1 || '',
          answers?.openQuestion2 || '',
          answers?.openQuestion3 || '',
        ]),
        resp.submittedAt?.seconds
          ? new Date(resp.submittedAt.seconds * 1000).toLocaleString('tr-TR')
          : ''
      ]
    })

    // CSV içeriğini oluştur
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    // BOM ekle (Türkçe karakterler için)
    const BOM = '\uFEFF'
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)

    link.setAttribute('href', url)
    link.setAttribute('download', `anket_verileri_${new Date().toLocaleDateString('tr-TR').replace(/\./g, '_')}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [users, responses, surveyConfig])

  if (userData?.group !== 'Admin') {
    return null
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface dark:text-white flex flex-col">
      {/* App Bar */}
      <nav className={`fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center ${isDark ? 'bg-black/40' : 'bg-gray-100'
        }`}>
        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-full transition ${isDark
              ? 'bg-primary-dark/30 text-primary-light'
              : 'bg-primary/20 text-primary'
              } hover:bg-opacity-80`}
            title={isDark ? 'Açık Mode' : 'Koyu Mode'}
          >
            <span className="material-symbols-rounded">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <h1 className="text-xl font-bold text-primary dark:text-primary-light">Admin Panel</h1>
        </div>
        <button
          onClick={() => logoutUser().then(() => navigate('/login'))}
          className="px-4 py-2 bg-error text-white rounded hover:bg-opacity-90 transition flex items-center gap-2"
        >
          <span className="material-symbols-rounded text-base">logout</span>
          Çıkış Yap
        </button>
      </nav>

      {/* Main Content - Sidebar + Right Panel Layout */}
      <main className="flex-1 pt-20 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-60 bg-surface-container border-r border-outline overflow-y-auto">
          <div className="p-4 space-y-2">
            {/* Menu Items */}
            <button
              onClick={() => setActiveMenu('survey')}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'survey'
                ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
                : 'hover:bg-surface-container-high'
                }`}
            >
              <span className="material-symbols-rounded">description</span>
              <span className="font-medium">Anket Hazırla</span>
            </button>

            <button
              onClick={() => setActiveMenu('responses')}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'responses'
                ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
                : 'hover:bg-surface-container-high'
                }`}
            >
              <span className="material-symbols-rounded">poll</span>
              <span className="font-medium">Anket Yanıtları</span>
            </button>

            <button
              onClick={() => setActiveMenu('users')}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'users'
                ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
                : 'hover:bg-surface-container-high'
                }`}
            >
              <span className="material-symbols-rounded">people</span>
              <span className="font-medium">Kullanıcıları Yönet</span>
            </button>

            <div className="border-t border-outline my-4 pt-4">
              <button
                onClick={() => navigate('/')}
                className="w-full text-left px-4 py-3 rounded-lg hover:bg-surface-container-high transition flex items-center gap-2"
              >
                <span className="material-symbols-rounded">arrow_back</span>
                <span className="font-medium text-sm">Videoya Dön</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Content Area */}
        <section className="flex-1 overflow-y-auto">
          <div className="max-w-full h-full flex flex-col">
            {/* Anket Hazırla */}
            {activeMenu === 'survey' && (
              <div className="p-6 space-y-4">
                <h2 className="text-2xl font-bold mb-6">Anket Hazırla</h2>

                {/* Action Buttons */}
                <div className="flex gap-3 flex-wrap">
                  <button
                    onClick={loadAllData}
                    className="px-4 py-2 bg-primary text-white dark:bg-primary-light dark:text-primary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
                  >
                    <span className="material-symbols-rounded text-base">refresh</span>
                    Verileri Yenile
                  </button>
                  <button
                    onClick={handleSeedTestUsers}
                    className="px-4 py-2 bg-secondary text-white dark:bg-secondary-light dark:text-secondary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
                  >
                    <span className="material-symbols-rounded text-base">group_add</span>
                    Test Verisi Ekle
                  </button>
                  <button
                    onClick={handleDeleteTestUsers}
                    className="px-4 py-2 bg-error text-white dark:bg-error-light dark:text-error-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
                  >
                    <span className="material-symbols-rounded text-base">delete</span>
                    Test Verilerini Sil
                  </button>
                </div>

                {/* Survey Builder Section */}
                {showBuilder && (
                  <div className="mt-6 border border-outline rounded-lg p-4 bg-surface-container-high/40">
                    <div className="flex gap-2 mb-4">
                      <button
                        onClick={handleSaveDraft}
                        className="px-3 py-2 text-sm bg-outline text-on-surface rounded hover:bg-outline/70 transition"
                      >
                        Taslak Kaydet
                      </button>
                      <button
                        onClick={handlePublish}
                        className="px-3 py-2 text-sm bg-primary text-white rounded hover:bg-opacity-90 transition"
                      >
                        Yayınla
                      </button>
                    </div>

                    {/* Video Group Tabs */}
                    <div className="mb-6">
                      <div className="flex gap-2 border-b border-outline">
                        {['Tümü', 'Kontrol', 'Deney'].map(group => (
                          <button
                            key={group}
                            onClick={() => setVideoGroupTab(group)}
                            className={`px-4 py-2 font-medium border-b-2 transition ${videoGroupTab === group
                              ? 'text-primary border-primary dark:text-primary-light dark:border-primary-light'
                              : 'text-on-surface-variant border-transparent hover:text-on-surface'
                              }`}
                          >
                            {group} Grubu
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Video Builder - Filtered by Group */}
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Video Input Section */}
                      <div className="space-y-4">
                        <h3 className="font-medium">Videolar</h3>
                        <div className="space-y-4 bg-surface-container p-4 rounded">
                          <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs text-on-surface-variant">Video Etiketi</label>
                              <input
                                value={videoForm.label}
                                onChange={(e) => setVideoForm({ ...videoForm, label: e.target.value })}
                                placeholder="Video etiketi"
                                className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs text-on-surface-variant">Video URL</label>
                              <input
                                value={videoForm.url}
                                onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })}
                                placeholder="Video URL"
                                className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs text-on-surface-variant">Grup</label>
                              <select
                                value={videoForm.group || 'Tümü'}
                                onChange={(e) => setVideoForm({ ...videoForm, group: e.target.value })}
                                className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                              >
                                <option value="Tümü">Tümü</option>
                                <option value="Kontrol">Kontrol</option>
                                <option value="Deney">Deney</option>
                              </select>
                            </div>
                          </div>

                          <button
                            onClick={addVideo}
                            className="w-full px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                          >
                            Video Ekle
                          </button>
                        </div>

                        {/* Video List - Filtered */}
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                          {surveyDraft.videos
                            .filter(v => videoGroupTab === 'Tümü' || v.group === videoGroupTab || v.group === 'Tümü')
                            .map((v, idx) => (
                              <div key={idx} className="text-sm bg-surface-container p-3 rounded border border-outline/40">
                                <div className="flex justify-between items-center">
                                  <span className="font-medium">{v.label}</span>
                                  <div className="flex items-center gap-2">
                                    <span className={`text-xs px-2 py-0.5 rounded ${v.group === 'Kontrol' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' :
                                      v.group === 'Deney' ? 'bg-green-500/20 text-green-600 dark:text-green-400' :
                                        'bg-gray-500/20 text-gray-600 dark:text-gray-400'
                                      }`}>
                                      {v.group || 'Tümü'}
                                    </span>
                                    <button
                                      onClick={() => {
                                        setEditingVideoIndex(idx)
                                        setVideoForm(normalizeVideo(v))
                                      }}
                                      className="text-xs px-2 py-1 bg-outline/60 rounded"
                                    >
                                      Düzenle
                                    </button>
                                    <button
                                      onClick={() => removeVideo(idx)}
                                      className="text-error text-xs"
                                    >
                                      Sil
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>

                      {/* Questions Section */}
                      <div className="space-y-4">
                        <h3 className="font-medium">Sorular</h3>
                        <div className="space-y-4 bg-surface-container p-4 rounded">
                          <input
                            value={questionForm.label}
                            onChange={(e) => setQuestionForm({ ...questionForm, label: e.target.value })}
                            placeholder="Soru başlığı"
                            className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                          />

                          <select
                            value={questionForm.type}
                            onChange={(e) => setQuestionForm({ ...questionForm, type: e.target.value })}
                            className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                          >
                            <option value="text">Text</option>
                            <option value="select">Select</option>
                            <option value="dropdown">Dropdown</option>
                          </select>

                          <button
                            onClick={addQuestion}
                            className="w-full px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                          >
                            Soru Ekle
                          </button>
                        </div>

                        {/* Questions List */}
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                          {surveyDraft.questions.map((q, idx) => (
                            <div key={idx} className="text-sm bg-surface-container p-3 rounded border border-outline/40">
                              <div className="flex justify-between items-center">
                                <span className="font-medium">{q.label}</span>
                                <button
                                  onClick={() => removeQuestion(idx)}
                                  className="text-error text-xs"
                                >
                                  Sil
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {surveyConfig?.published && (
                      <p className="text-xs text-on-surface-variant mt-3">Yayınlanan anket güncellendiğinde yeni sürüm devreye girecektir.</p>
                    )}
                  </div>
                )}

                <button
                  onClick={() => setShowBuilder(!showBuilder)}
                  className="px-3 py-2 text-sm bg-outline text-on-surface rounded hover:bg-outline/70 transition"
                >
                  {showBuilder ? 'Kapat' : 'Aç'}
                </button>
              </div>
            )}

            {/* Anket Yanıtları */}
            {activeMenu === 'responses' && (
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6">Anket Yanıtları</h2>
                <p className="text-on-surface-variant">Anket yanıtları tablosunu buraya ekleyebiliriz...</p>
              </div>
            )}

            {/* Kullanıcıları Yönet */}
            {activeMenu === 'users' && (
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6">Kullanıcıları Yönet</h2>
                <p className="text-on-surface-variant">Kullanıcı yönetimi tablosunu buraya ekleyebiliriz...</p>
              </div>
            )}
          </div>
        </section>
      </main >
    </div >
  )
  {/* App Bar */ }
  <nav className={`fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center ${isDark ? 'bg-black/40' : 'bg-gray-100'
    }`}>
    <div className="flex items-center gap-4">
      <button
        onClick={toggleTheme}
        className={`p-2 rounded-full transition ${isDark
          ? 'bg-primary-dark/30 text-primary-light'
          : 'bg-primary/20 text-primary'
          } hover:bg-opacity-80`}
        title={isDark ? 'Açık Mode' : 'Koyu Mode'}
      >
        <span className="material-symbols-rounded">
          {isDark ? 'light_mode' : 'dark_mode'}
        </span>
      </button>
      <h1 className="text-lg font-medium">Admin Panel</h1>
    </div>
    <button
      onClick={handleLogout}
      className="flex items-center gap-2 px-4 py-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition text-on-surface dark:text-white"
    >
      <span className="material-symbols-rounded text-sm">logout</span>
      <span>Çıkış</span>
    </button>
  </nav>

  {/* Main Content */ }
  <main className="flex-1 pt-20 px-4 pb-8">
    <div className="max-w-[95%] mx-auto bg-surface-container rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-primary text-white dark:bg-primary-light dark:text-primary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded text-base">arrow_back</span>
            Videoya Dön
          </button>
          <button
            onClick={loadAllData}
            className="px-4 py-2 bg-primary text-white dark:bg-primary-light dark:text-primary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded text-base">refresh</span>
            Verileri Yenile
          </button>
          <button
            onClick={handleSeedTestUsers}
            className="px-4 py-2 bg-secondary text-white dark:bg-secondary-light dark:text-secondary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded text-base">group_add</span>
            Test Verisi Ekle
          </button>
          <button
            onClick={handleDeleteTestUsers}
            className="px-4 py-2 bg-error text-white dark:bg-error-light dark:text-error-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded text-base">delete</span>
            Test Verilerini Sil
          </button>
          <button
            onClick={exportToExcel}
            className="px-4 py-2 bg-primary text-white dark:bg-primary-light dark:text-primary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded text-base">download</span>
            Excel İndir
          </button>
        </div>
      </div>

      {/* Anket Hazırla (collapse) */}
      <div className="mb-8 border border-outline rounded-lg p-4 bg-surface-container-high/40">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Anket Hazırla</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowBuilder((v) => !v)}
              className="px-3 py-2 text-sm bg-outline text-on-surface rounded hover:bg-outline/70 transition"
            >
              {showBuilder ? 'Kapat' : 'Aç'}
            </button>
            {showBuilder && (
              <>
                <button
                  onClick={handleSaveDraft}
                  className="px-3 py-2 text-sm bg-outline text-on-surface rounded hover:bg-outline/70 transition"
                >
                  Taslak Kaydet
                </button>
                <button
                  onClick={handlePublish}
                  className="px-3 py-2 text-sm bg-primary text-white rounded hover:bg-opacity-90 transition"
                >
                  Yayınla
                </button>
              </>
            )}
          </div>
        </div>

        {showBuilder && (
          <div className="mt-4 space-y-4">
            {/* Bilgilendirme */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <span className="material-symbols-rounded text-blue-600 dark:text-blue-400">info</span>
                <div className="text-sm text-blue-900 dark:text-blue-200">
                  <p className="font-semibold mb-1">Grup Bazlı Video Sistemi</p>
                  <p>• <strong>Kontrol</strong> ve <strong>Deney</strong> grupları aynı anketi görecek ancak farklı videolar izleyecekler.</p>
                  <p>• Her video için "Hangi Grup İçin?" dropdown'ından <strong>Kontrol</strong>, <strong>Deney</strong> veya <strong>Tümü</strong> seçebilirsiniz.</p>
                  <p>• <strong>Tümü</strong> seçeneği tüm gruplara gösterilir. Grup seçimi yapılan videolar sadece o gruba gösterilir.</p>
                  <p className="mt-2 text-xs opacity-75">Kullanıcılar kendi gruplarına ait videoları otomatik olarak göreceklerdir.</p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-medium">Videolar (sıralı)</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs text-on-surface-variant">Video Etiketi</label>
                      <input
                        value={videoForm.label}
                        onChange={(e) => setVideoForm({ ...videoForm, label: e.target.value })}
                        placeholder="Video etiketi"
                        className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-on-surface-variant">Video URL</label>
                      <input
                        value={videoForm.url}
                        onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })}
                        placeholder="Video URL"
                        className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-on-surface-variant">Hangi Grup İçin?</label>
                      <select
                        value={videoForm.group || 'Tümü'}
                        onChange={(e) => setVideoForm({ ...videoForm, group: e.target.value })}
                        className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                      >
                        <option value="Tümü">Tümü</option>
                        <option value="Kontrol">Kontrol</option>
                        <option value="Deney">Deney</option>
                      </select>
                    </div>
                  </div>

                  <div className="border border-outline rounded p-4 bg-surface-container space-y-4">
                    <h4 className="text-sm font-semibold">Video Sorusu</h4>
                    <div className="space-y-1">
                      <label className="text-xs text-on-surface-variant">Genel Soru</label>
                      <input
                        type="text"
                        value={videoForm.generalQuestion || ''}
                        onChange={(e) => setVideoForm({ ...videoForm, generalQuestion: e.target.value })}
                        placeholder="Bu video için genel soruyu yazın"
                        className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                      />
                    </div>

                    {/* Soru 1 */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-on-surface-variant">1. Soru</label>
                        <input
                          type="text"
                          value={videoForm.question1}
                          onChange={(e) => setVideoForm({ ...videoForm, question1: e.target.value })}
                          placeholder="Soru metni yazın"
                          className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-on-surface-variant">1. Sorunun Video Bağlantısı</label>
                        <select
                          value={videoForm.nextVideo1}
                          onChange={(e) => setVideoForm({ ...videoForm, nextVideo1: e.target.value })}
                          className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                        >
                          <option value="">Seçiniz</option>
                          {surveyDraft.videos.map((v, idx) => (
                            <option key={`${v.label}-${idx}`} value={v.label}>{v.label || `Video ${idx + 1}`}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Soru 2 */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-on-surface-variant">2. Soru</label>
                        <input
                          type="text"
                          value={videoForm.question2}
                          onChange={(e) => setVideoForm({ ...videoForm, question2: e.target.value })}
                          placeholder="Soru metni yazın"
                          className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-on-surface-variant">2. Sorunun Video Bağlantısı</label>
                        <select
                          value={videoForm.nextVideo2}
                          onChange={(e) => setVideoForm({ ...videoForm, nextVideo2: e.target.value })}
                          className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                        >
                          <option value="">Seçiniz</option>
                          {surveyDraft.videos.map((v, idx) => (
                            <option key={`${v.label}-${idx}`} value={v.label}>{v.label || `Video ${idx + 1}`}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 col-span-2">
                    <button
                      onClick={addVideo}
                      className="flex-1 px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                    >
                      {editingVideoIndex !== null ? 'Videoyu Güncelle' : 'Video Ekle'}
                    </button>
                    {editingVideoIndex !== null && (
                      <button
                        onClick={() => { setEditingVideoIndex(null); setVideoForm(emptyVideo) }}
                        className="px-3 py-2 bg-outline text-on-surface rounded hover:bg-outline/70 transition"
                      >
                        İptal
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  {surveyDraft.videos.map((v, idx) => (
                    <div
                      key={`${v.label}-${idx}`}
                      draggable
                      onDragStart={() => handleVideoDragStart(idx)}
                      onDragOver={handleVideoDragOver}
                      onDrop={() => handleVideoDrop(idx)}
                      className={`text-sm bg-surface-container p-3 rounded border border-outline/40 space-y-2 cursor-move transition ${draggedVideoIndex === idx ? 'opacity-50 border-primary' : ''}`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{idx + 1}. {v.label}</span>
                          <span className={`text-xs px-2 py-0.5 rounded ${v.group === 'Kontrol' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' :
                            v.group === 'Deney' ? 'bg-green-500/20 text-green-600 dark:text-green-400' :
                              'bg-gray-500/20 text-gray-600 dark:text-gray-400'
                            }`}>
                            {v.group || 'Tümü'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => moveVideo(idx, -1)} className="text-xs px-2 py-1 bg-outline/40 rounded" title="Yukarı">↑</button>
                          <button onClick={() => moveVideo(idx, 1)} className="text-xs px-2 py-1 bg-outline/40 rounded" title="Aşağı">↓</button>
                          <button onClick={() => { setEditingVideoIndex(idx); setVideoForm(normalizeVideo(v)) }} className="text-xs px-2 py-1 bg-outline/60 rounded" title="Düzenle">Düzenle</button>
                          <button onClick={() => removeVideo(idx)} className="text-error text-xs">Sil</button>
                        </div>
                      </div>
                      {(v.question1 || v.question2) && (
                        <div className="text-xs text-on-surface-variant space-y-1">
                          {v.question1 && (
                            <div className="flex justify-between items-center gap-2">
                              <div className="flex items-center gap-2">
                                <span className="material-symbols-rounded text-sm">{getQuestionIcon(v.question1)}</span>
                                <span className="font-semibold">1. {v.question1}</span>
                              </div>
                              <span className="font-medium">→ {v.nextVideo1 || '—'}</span>
                            </div>
                          )}
                          {v.question2 && (
                            <div className="flex justify-between items-center gap-2">
                              <div className="flex items-center gap-2">
                                <span className="material-symbols-rounded text-sm">{getQuestionIcon(v.question2)}</span>
                                <span className="font-semibold">2. {v.question2}</span>
                              </div>
                              <span className="font-medium">→ {v.nextVideo2 || '—'}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {!surveyDraft.videos.length && <p className="text-xs text-on-surface-variant">Henüz video eklenmedi.</p>}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-medium">Sorular</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={questionForm.label}
                    onChange={(e) => setQuestionForm({ ...questionForm, label: e.target.value })}
                    placeholder="Soru başlığı"
                    className="px-3 py-1.5 rounded border border-outline bg-surface-container-high col-span-2"
                  />
                  <input
                    value={questionForm.id || `q_${editingQuestionIndex !== null ? editingQuestionIndex + 1 : surveyDraft.questions.length + 1}`}
                    readOnly
                    placeholder="(Otomatik) ID"
                    className="px-3 py-1.5 rounded border border-outline bg-surface-container-high text-on-surface-variant"
                  />
                  <select
                    value={questionForm.type}
                    onChange={(e) => setQuestionForm({ ...questionForm, type: e.target.value })}
                    className="px-3 py-2 rounded border border-outline bg-surface-container-high"
                  >
                    <option value="text">Text</option>
                    <option value="multitext">MultiText</option>
                    <option value="select">Select</option>
                    <option value="dropdown">Dropdown</option>
                    <option value="number">Number</option>
                  </select>
                  <input
                    value={questionForm.options}
                    onChange={(e) => setQuestionForm({ ...questionForm, options: e.target.value })}
                    placeholder="Seçenekler (virgülle)"
                    className="px-3 py-2 rounded border border-outline bg-surface-container-high col-span-2"
                    disabled={!['select', 'dropdown'].includes(questionForm.type)}
                  />
                  <label className="flex items-center gap-2 text-sm col-span-2">
                    <input
                      type="checkbox"
                      checked={questionForm.required}
                      onChange={(e) => setQuestionForm({ ...questionForm, required: e.target.checked })}
                    />
                    Zorunlu
                  </label>
                  <div className="flex gap-2 col-span-2">
                    <button
                      onClick={addQuestion}
                      className="flex-1 px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                    >
                      {editingQuestionIndex !== null ? 'Soruyu Güncelle' : 'Soru Ekle'}
                    </button>
                    {editingQuestionIndex !== null && (
                      <button
                        onClick={() => { setEditingQuestionIndex(null); setQuestionForm(emptyQuestion) }}
                        className="px-3 py-2 bg-outline text-on-surface rounded hover:bg-outline/70 transition"
                      >
                        İptal
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {surveyDraft.questions.map((q, idx) => (
                    <div key={q.id || idx} className="flex justify-between items-start text-sm bg-surface-container p-2 rounded gap-2">
                      <div>
                        <div className="font-medium">{idx + 1}. {q.label}</div>
                        <div className="text-xs text-on-surface-variant">{q.type} {q.required ? '(zorunlu)' : ''}</div>
                        {q.options?.length ? <div className="text-xs text-on-surface-variant">{q.options.join(', ')}</div> : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => moveQuestion(idx, -1)} className="text-xs px-2 py-1 bg-outline/40 rounded" title="Yukarı">↑</button>
                        <button onClick={() => moveQuestion(idx, 1)} className="text-xs px-2 py-1 bg-outline/40 rounded" title="Aşağı">↓</button>
                        <button
                          onClick={() => {
                            setEditingQuestionIndex(idx)
                            setQuestionForm({
                              ...q,
                              options: q.options?.length ? q.options.join(', ') : '',
                            })
                          }}
                          className="text-xs px-2 py-1 bg-outline/60 rounded"
                          title="Düzenle"
                        >
                          Düzenle
                        </button>
                        <button onClick={() => removeQuestion(idx)} className="text-error text-xs">Sil</button>
                      </div>
                    </div>
                  ))}
                  {!surveyDraft.questions.length && <p className="text-xs text-on-surface-variant">Henüz soru eklenmedi.</p>}
                </div>

                {/* Anket Tetikleme Ayarları */}
                <div className="space-y-4 border border-outline rounded-lg p-4 bg-surface-container-high/30 mt-4">
                  <h3 className="font-medium text-lg">Anket Tetikleme Ayarları</h3>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-on-surface mb-2">Tetikleme Modu</label>
                      <div className="space-y-2">
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            checked={surveyDraft.triggerMode === 'test'}
                            onChange={() => setSurveyDraft({ ...surveyDraft, triggerMode: 'test', triggerTime: 5 })}
                            className="w-4 h-4"
                          />
                          <span>Test Modu (5 saniye sonra)</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            checked={surveyDraft.triggerMode === 'progress'}
                            onChange={() => setSurveyDraft({ ...surveyDraft, triggerMode: 'progress' })}
                            className="w-4 h-4"
                          />
                          <span>Video İlerleme Yüzdesi (%75 ve %85)</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            checked={surveyDraft.triggerMode === 'none'}
                            onChange={() => setSurveyDraft({ ...surveyDraft, triggerMode: 'none' })}
                            className="w-4 h-4"
                          />
                          <span>YOK (%99 izlenildiğinde)</span>
                        </label>
                      </div>
                    </div>

                    {surveyDraft.triggerMode === 'test' && (
                      <div className="p-3 bg-primary/10 rounded text-sm">
                        <strong>Aktif Mod:</strong> Anket sorusu, video başladığından 5 saniye sonra çıkacak
                      </div>
                    )}

                    {surveyDraft.triggerMode === 'progress' && (
                      <div className="p-3 bg-primary/10 rounded text-sm">
                        <strong>Aktif Mod:</strong> Anket sorusu, video'nun %75 ve %85'i izlendikten sonra çıkacak
                      </div>
                    )}

                    {surveyDraft.triggerMode === 'none' && (
                      <div className="p-3 bg-primary/10 rounded text-sm">
                        <strong>Aktif Mod:</strong> Anket sorusu, video %99 izlenildiğinde çıkacak
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {surveyConfig?.published && (
          <p className="text-xs text-on-surface-variant mt-3">Yayınlanan anket güncellendiğinde yeni sürüm devreye girecektir.</p>
        )}
      </div>

      <h1 className="text-3xl font-bold text-center mb-8 pb-4 border-b-2 border-outline">
        Doktora Anket Çalışması - Yönetim Paneli
      </h1>

      {loadError && (
        <div className="mb-4 p-4 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-100 rounded-lg">
          <strong>Hata:</strong> {loadError}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-on-surface dark:text-on-surface-variant">Veriler yükleniyor...</div>
      ) : (
        <>
          <div className="mb-4 text-sm text-on-surface-variant flex justify-between items-center">
            <span>Toplam Yanıt: <strong>{responses.length}</strong></span>
            <span>Onaylı: <strong>{users.filter(u => u.isApproved).length}</strong> | Bekleyen: <strong>{users.filter(u => !u.isApproved).length}</strong></span>
            <span>Anket Tamamlayan: <strong>{responses.length}</strong></span>
          </div>

          {/* Tab Butonları */}
          <div className="mb-4 flex gap-2 border-b border-outline">
            <button
              onClick={() => setActiveTab('responses')}
              className={`px-4 py-2 font-medium border-b-2 transition ${activeTab === 'responses'
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
            >
              Anket Yanıtları ({responses.length})
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-4 py-2 font-medium border-b-2 transition ${activeTab === 'users'
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
            >
              Tüm Kullanıcılar ({users.length})
            </button>
          </div>

          {/* Anket Yanıtları Tablosu */}
          {activeTab === 'responses' && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-container-high/50 border-b border-outline">
                    <th className="text-left p-2 border-b font-semibold">E-posta</th>
                    <th className="text-left p-2 border-b font-semibold">Kullanıcı Tipi</th>
                    <th className="text-left p-2 border-b font-semibold">Grup</th>
                    <th className="text-left p-2 border-b font-semibold">Onay Durumu</th>
                    {(surveyConfig?.videos?.length
                      ? surveyConfig.videos.map((v, idx) => ({ id: `choice_${idx + 1}`, label: v.label || `Video ${idx + 1}` }))
                      : [1, 2, 3, 4, 5].map((n) => ({ id: `choice_${n}`, label: `Video Seçim ${n}` }))
                    ).map((v) => (
                      <th key={v.id} className="text-center p-2 border-b font-semibold">{v.label}</th>
                    ))}
                    <th className="text-left p-2 border-b font-semibold">Video Sonucu</th>
                    {surveyConfig?.questions?.length ? null : (
                      <>
                        <th className="text-left p-2 border-b font-semibold">Ad Soyad</th>
                        <th className="text-left p-2 border-b font-semibold">Yaş</th>
                        <th className="text-left p-2 border-b font-semibold">Eğitim Durumu</th>
                        <th className="text-left p-2 border-b font-semibold">Gelir Düzeyi</th>
                      </>
                    )}
                    {(surveyConfig?.questions?.length
                      ? surveyConfig.questions
                      : [
                        { id: 'likert1', label: 'Soru 1' },
                        { id: 'likert2', label: 'Soru 2' },
                        { id: 'likert3', label: 'Soru 3' },
                        { id: 'likert4', label: 'Soru 4' },
                        { id: 'likert5', label: 'Soru 5' },
                      ]
                    ).map((q) => (
                      <th key={q.id} className="text-center p-2 border-b font-semibold">{q.label || q.id}</th>
                    ))}
                    {surveyConfig?.questions?.length ? null : (
                      <th className="text-left p-2 border-b font-semibold">Açık Uçlu</th>
                    )}
                    <th className="text-left p-2 border-b font-semibold">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {responses.map((resp) => {
                    const user = users.find((u) => u.uid === (resp.userRef || resp.uid)) || {}
                    const answers = resp.answers || user.survey?.answers || user.survey || {}
                    return (
                      <tr key={resp.uid} className="hover:bg-surface-container border-b border-outline/30">
                        <td className="p-2 border-b text-xs">{resp.userEmail || user.email || '-'}</td>
                        <td className="p-2 border-b">{resp.userType || user.type || '-'}</td>
                        <td className="p-2 border-b">{user.group || '-'}</td>
                        <td className="p-2 border-b">
                          <span
                            className={`font-bold ${user.isApproved ? 'text-primary dark:text-primary-light' : 'text-orange-500'}`}
                          >
                            {user.isApproved ? 'Onaylı' : 'Bekliyor'}
                          </span>
                        </td>
                        {(surveyConfig?.videos?.length
                          ? surveyConfig.videos.map((v, idx) => ({ id: `choice_${idx + 1}`, label: v.label || `Video ${idx + 1}` }))
                          : [1, 2, 3, 4, 5].map((n) => ({ id: `choice_${n}`, label: `Video Seçim ${n}` }))
                        ).map((v) => (
                          <td key={`${resp.uid}-${v.id}`} className="p-2 border-b text-center">{user[v.id] || '-'}</td>
                        ))}
                        <td className="p-2 border-b">{user.choice || resp.finalResult || '-'}</td>
                        {surveyConfig?.questions?.length ? null : (
                          <>
                            <td className="p-2 border-b">{answers?.name || '-'}</td>
                            <td className="p-2 border-b">{answers?.age || '-'}</td>
                            <td className="p-2 border-b">{answers?.education || '-'}</td>
                            <td className="p-2 border-b">{answers?.income || '-'}</td>
                          </>
                        )}
                        {(surveyConfig?.questions?.length
                          ? surveyConfig.questions
                          : [
                            { id: 'likert1', label: 'Soru 1' },
                            { id: 'likert2', label: 'Soru 2' },
                            { id: 'likert3', label: 'Soru 3' },
                            { id: 'likert4', label: 'Soru 4' },
                            { id: 'likert5', label: 'Soru 5' },
                          ]
                        ).map((q) => {
                          const value = answers?.[q.id]
                          const fallback = q.id.startsWith('likert') ? mapLikert(answers?.[q.id]) : answers?.[q.id]
                          return (
                            <td key={`${resp.uid}-${q.id}`} className="p-2 border-b text-center">{value || fallback || '-'}</td>
                          )
                        })}
                        {surveyConfig?.questions?.length ? null : (
                          <td className="p-2 border-b">
                            {answers && (
                              <button
                                onClick={() => {
                                  alert(
                                    `Açık Uçlu Cevaplar:\n\n` +
                                    `Soru 1: ${answers.openQuestion1 || '-'}\n\n` +
                                    `Soru 2: ${answers.openQuestion2 || '-'}\n\n` +
                                    `Soru 3: ${answers.openQuestion3 || '-'}`
                                  )
                                }}
                                className="px-3 py-1 bg-primary text-white dark:bg-primary-light dark:text-primary-dark text-xs rounded hover:bg-opacity-90 transition"
                              >
                                Cevaplar
                              </button>
                            )}
                          </td>
                        )}
                        <td className="p-2 border-b">
                          <button
                            onClick={() => handleToggleApprove(resp.userRef || resp.uid, !!user.isApproved)}
                            className={`px-3 py-1 text-xs rounded hover:bg-opacity-90 transition ${user.isApproved
                              ? 'bg-orange-500 text-white'
                              : 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
                              }`}
                          >
                            {user.isApproved ? 'Onayı İptal Et' : 'Onayla'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Tüm Kullanıcılar Tablosu */}
          {activeTab === 'users' && (
            <div className="overflow-x-auto">
              {/* Filtre Dropdown'ları */}
              <div className="mb-4 flex gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-on-surface mb-1">Kategori Filtrele</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-4 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface"
                  >
                    <option value="all">Tümü</option>
                    <option value="AB">AB</option>
                    <option value="C1">C1</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-on-surface mb-1">Grup Filtrele</label>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="px-4 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface"
                  >
                    <option value="all">Tümü</option>
                    <option value="Kontrol">Kontrol</option>
                    <option value="Deney">Deney</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <div className="px-4 py-2 bg-primary/10 dark:bg-primary-light/10 rounded-lg">
                  <span className="text-sm font-semibold text-primary dark:text-primary-light">
                    Toplam: {users.filter(user => {
                      const categoryMatch = selectedCategory === 'all' || user.type === selectedCategory
                      const groupMatch = selectedGroup === 'all' || user.group === selectedGroup
                      return categoryMatch && groupMatch
                    }).length} kullanıcı
                  </span>
                </div>
              </div>

              <div className="max-h-[600px] overflow-y-auto scrollbar-thin scrollbar-thumb-primary/50 scrollbar-track-surface-container hover:scrollbar-thumb-primary/70 dark:scrollbar-thumb-primary-light/50 dark:scrollbar-track-surface-container-high dark:hover:scrollbar-thumb-primary-light/70">
                <table className="w-full border-collapse text-sm">
                  <thead className="sticky top-0 bg-surface-container z-10">
                    <tr>
                      <th className="text-left p-2 border-b font-semibold">E-mail</th>
                      <th className="text-left p-2 border-b font-semibold">Ad Soyad</th>
                      <th className="text-left p-2 border-b font-semibold">Yaş</th>
                      <th className="text-left p-2 border-b font-semibold">Eğitim</th>
                      <th className="text-left p-2 border-b font-semibold">Gelir</th>
                      <th className="text-left p-2 border-b font-semibold">Kategori</th>
                      <th className="text-left p-2 border-b font-semibold">Grup</th>
                      <th className="text-left p-2 border-b font-semibold">Kayıt Tarihi</th>
                      <th className="text-left p-2 border-b font-semibold">Onay Durumu</th>
                      <th className="text-left p-2 border-b font-semibold">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users
                      .filter(user => {
                        const categoryMatch = selectedCategory === 'all' || user.type === selectedCategory
                        const groupMatch = selectedGroup === 'all' || user.group === selectedGroup
                        return categoryMatch && groupMatch
                      })
                      .sort((a, b) => {
                        // Admin grubu en sona
                        if (a.group === 'Admin' && b.group !== 'Admin') return 1
                        if (a.group !== 'Admin' && b.group === 'Admin') return -1
                        return 0
                      })
                      .map((user) => (
                        <tr key={user.uid} className="hover:bg-surface-container border-b border-outline/30">
                          <td className="p-2 border-b">{user.email || '-'}</td>
                          <td className="p-2 border-b">{user.fullName || '-'}</td>
                          <td className="p-2 border-b">{user.age || '-'}</td>
                          <td className="p-2 border-b">{user.education || '-'}</td>
                          <td className="p-2 border-b">{user.income || '-'}</td>
                          <td className="p-2 border-b">{user.type || '-'}</td>
                          <td className="p-2 border-b">{user.group || '-'}</td>
                          <td className="p-2 border-b">
                            {user.createdAt ? (() => {
                              const date = new Date(user.createdAt.toDate?.() || user.createdAt)
                              const dateStr = date.toLocaleDateString('tr-TR')
                              const timeStr = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                              return `${dateStr} - ${timeStr}`
                            })() : '-'}
                          </td>
                          <td className="p-2 border-b">
                            <span
                              className={`font-bold ${user.isApproved ? 'text-primary dark:text-primary-light' : 'text-orange-500'}`}
                            >
                              {user.isApproved ? 'Onaylı' : 'Bekliyor'}
                            </span>
                          </td>
                          <td className="p-2 border-b">
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setEditingUserId(user.uid)
                                  setEditFormData({
                                    fullName: user.fullName || '',
                                    age: user.age || '',
                                    education: user.education || '',
                                    income: user.income || '',
                                    type: user.type || '',
                                    group: user.group || ''
                                  })
                                }}
                                className="px-3 py-1 text-xs rounded bg-blue-500 text-white hover:bg-blue-600 transition"
                              >
                                Düzenle
                              </button>
                              <button
                                onClick={() => handleToggleApprove(user.uid, user.isApproved)}
                                className={`px-3 py-1 text-xs rounded hover:bg-opacity-90 transition ${user.isApproved
                                  ? 'bg-orange-500 text-white'
                                  : 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
                                  }`}
                              >
                                {user.isApproved ? 'İptal' : 'Onayla'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Kullanıcı Düzenleme Modal */}
          {editingUserId && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white dark:bg-surface rounded-lg shadow-xl max-w-md w-full p-6">
                <h2 className="text-2xl font-bold mb-6 text-on-surface">Kullanıcı Düzenle</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">Ad Soyad</label>
                    <input
                      type="text"
                      value={editFormData.fullName}
                      onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                      className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface dark:bg-surface-container-high dark:text-on-surface"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">Yaş</label>
                    <input
                      type="number"
                      value={editFormData.age}
                      onChange={(e) => setEditFormData({ ...editFormData, age: e.target.value })}
                      className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface dark:bg-surface-container-high dark:text-on-surface"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">Eğitim</label>
                    <select
                      value={editFormData.education}
                      onChange={(e) => setEditFormData({ ...editFormData, education: e.target.value })}
                      className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface dark:bg-surface-container-high dark:text-on-surface"
                    >
                      <option value="">Seçiniz</option>
                      <option value="İlkokul">İlkokul</option>
                      <option value="Ortaokul">Ortaokul</option>
                      <option value="Lise">Lise</option>
                      <option value="Üniversite">Üniversite</option>
                      <option value="Yüksek Lisans">Yüksek Lisans</option>
                      <option value="Doktora">Doktora</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">Gelir</label>
                    <select
                      value={editFormData.income}
                      onChange={(e) => setEditFormData({ ...editFormData, income: e.target.value })}
                      className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface dark:bg-surface-container-high dark:text-on-surface"
                    >
                      <option value="">Seçiniz</option>
                      <option value="0-30000">0-30000</option>
                      <option value="30000-60000">30000-60000</option>
                      <option value="60000-90000">60000-90000</option>
                      <option value="90000+">90000-üzeri</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">Kategori</label>
                    <select
                      value={editFormData.type}
                      onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                      className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface dark:bg-surface-container-high dark:text-on-surface"
                    >
                      <option value="">Seçiniz</option>
                      <option value="AB">AB</option>
                      <option value="C1">C1</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">Grup</label>
                    <select
                      value={editFormData.group}
                      onChange={(e) => setEditFormData({ ...editFormData, group: e.target.value })}
                      className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface dark:bg-surface-container-high dark:text-on-surface"
                    >
                      <option value="">Seçiniz</option>
                      <option value="Kontrol">Kontrol</option>
                      <option value="Deney">Deney</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 mt-6">
                  <button
                    onClick={async () => {
                      try {
                        await updateUser(editingUserId, {
                          fullName: editFormData.fullName,
                          age: parseInt(editFormData.age) || null,
                          education: editFormData.education,
                          income: editFormData.income,
                          type: editFormData.type,
                          group: editFormData.group
                        })
                        setEditingUserId(null)
                        // Refresh users
                        const updatedUsers = await getAllUsers()
                        setUsers(updatedUsers)
                      } catch (err) {
                        alert(`Hata: ${err.message}`)
                      }
                    }}
                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition"
                  >
                    Kaydet
                  </button>
                  <button
                    onClick={() => setEditingUserId(null)}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 transition"
                  >
                    İptal
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

}

      export default AdminPanel
