import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { logoutUser } from '../services/auth.service.js'
import {
  approveUser,
  getAllUsers,
  getSurveyConfig,
  unapproveUser
} from '../services/database.service.js'

const AdminPanel = ({ toggleTheme, isDark }) => {
  const { userData } = useAuth()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [surveyConfig, setSurveyConfig] = useState(null)
  const [surveyDraft, setSurveyDraft] = useState({ videos: [], questions: [], published: false })

  const emptyVideo = { label: '', url: '' }
  const emptyQuestion = { id: '', label: '', type: 'text', options: '', required: true }
  const [videoForm, setVideoForm] = useState(emptyVideo)
  const [questionForm, setQuestionForm] = useState(emptyQuestion)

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

  const addVideo = () => {
    if (!videoForm.label.trim() || !videoForm.url.trim()) return
    setSurveyDraft(prev => ({ ...prev, videos: [...prev.videos, videoForm] }))
    setVideoForm(emptyVideo)
  }

  const removeVideo = (idx) => {
    setSurveyDraft(prev => ({ ...prev, videos: prev.videos.filter((_, i) => i !== idx) }))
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

    setSurveyDraft(prev => ({ ...prev, questions: [...prev.questions, question] }))
    setQuestionForm(emptyQuestion)
  }

  const removeQuestion = (idx) => {
    setSurveyDraft(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== idx) }))
  }

  const handlePublish = async () => {
    try {
      await publishSurveyConfig(surveyDraft)
      await loadSurveyConfig()
      alert('Anket yayınlandı')
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  const handleSaveDraft = async () => {
    try {
      await saveSurveyConfig({ ...surveyDraft, published: false })
      await loadSurveyConfig()
      alert('Taslak kaydedildi')
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  useSessionTimeout()

  const loadUsers = useCallback(async () => {
    try {
      const allUsers = await getAllUsers()
      setUsers(allUsers)
    } catch (error) {
      console.error('Error loading users:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadSurveyConfig = useCallback(async () => {
    const config = await getSurveyConfig()
    if (config) {
      setSurveyConfig(config)
      setSurveyDraft({ videos: config.videos || [], questions: config.questions || [], published: !!config.published })
    }
  }, [])

  useEffect(() => {
    loadUsers()
    loadSurveyConfig()
  }, [loadUsers, loadSurveyConfig])

  const handleToggleApprove = useCallback(async (userId, isApproved) => {
    const confirmMsg = isApproved ? 'Onayı kaldırmak istiyor musunuz?' : 'Kullanıcıyı onaylıyor musunuz?'
    if (!confirm(confirmMsg)) return

    try {
      if (isApproved) {
        await unapproveUser(userId)
      } else {
        await approveUser(userId)
      }
      await loadUsers()
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }, [loadUsers])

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
    const questionColumns = surveyConfig?.questions?.length
      ? surveyConfig.questions
      : [
        { id: 'likert1', label: 'Soru 1' },
        { id: 'likert2', label: 'Soru 2' },
        { id: 'likert3', label: 'Soru 3' },
        { id: 'likert4', label: 'Soru 4' },
        { id: 'likert5', label: 'Soru 5' },
      ]

    const headers = [
      'E-posta',
      'Kullanıcı Tipi',
      'Grup',
      'Onay Durumu',
      'Video Seçim 1',
      'Video Seçim 2',
      'Video Seçim 3',
      'Video Seçim 4',
      'Video Seçim 5',
      'Video Sonucu',
      'Ad Soyad',
      'Yaş',
      'Eğitim Durumu',
      'Gelir Düzeyi',
      ...questionColumns.map((q) => q.label || q.id || 'Soru'),
      'Açık Uçlu Soru 1',
      'Açık Uçlu Soru 2',
      'Açık Uçlu Soru 3',
      'Kayıt Tarihi'
    ]

    const getAnswer = (user, q) => {
      if (user.survey?.answers && q.id) {
        return user.survey.answers[q.id] || ''
      }
      // Geriye dönük destek
      if (q.id === 'likert1') return mapLikert(user.survey?.likert1)
      if (q.id === 'likert2') return mapLikert(user.survey?.likert2)
      if (q.id === 'likert3') return mapLikert(user.survey?.likert3)
      if (q.id === 'likert4') return mapLikert(user.survey?.likert4)
      if (q.id === 'likert5') return mapLikert(user.survey?.likert5)
      return ''
    }

    const rows = users.map(user => [
      user.email || '',
      user.type || '',
      user.group || '',
      user.isApproved ? 'Onaylı' : 'Bekliyor',
      user.choice_1 || '',
      user.choice_2 || '',
      user.choice_3 || '',
      user.choice_4 || '',
      user.choice_5 || '',
      user.choice || '',
      user.survey?.name || '',
      user.survey?.age || '',
      user.survey?.education || '',
      user.survey?.income || '',
      ...questionColumns.map((q) => getAnswer(user, q)),
      user.survey?.openQuestion1 || '',
      user.survey?.openQuestion2 || '',
      user.survey?.openQuestion3 || '',
      user.survey?.submittedAt ? new Date(user.survey.submittedAt.seconds * 1000).toLocaleString('tr-TR') : ''
    ])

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
  }, [users])

  if (userData?.type !== 'Admin') {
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

      {/* Main Content */}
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
                onClick={loadUsers}
                className="px-4 py-2 bg-primary text-white dark:bg-primary-light dark:text-primary-dark rounded hover:bg-opacity-90 transition flex items-center gap-2"
              >
                <span className="material-symbols-rounded text-base">refresh</span>
                Verileri Yenile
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

          {/* Anket Hazırla */}
          <div className="mb-8 border border-outline rounded-lg p-4 bg-surface-container-high/40">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Anket Hazırla</h2>
              <div className="flex gap-2">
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
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-medium">Videolar (sıralı)</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={videoForm.label}
                    onChange={(e) => setVideoForm({ ...videoForm, label: e.target.value })}
                    placeholder="Video etiketi"
                    className="px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                  <input
                    value={videoForm.url}
                    onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })}
                    placeholder="Video URL"
                    className="px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                  <button
                    onClick={addVideo}
                    className="col-span-2 px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                  >
                    Video Ekle
                  </button>
                </div>
                <div className="space-y-2">
                  {surveyDraft.videos.map((v, idx) => (
                    <div key={`${v.label}-${idx}`} className="flex justify-between items-center text-sm bg-surface-container p-2 rounded">
                      <span>{idx + 1}. {v.label}</span>
                      <button onClick={() => removeVideo(idx)} className="text-error text-xs">Sil</button>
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
                    className="px-3 py-2 rounded border border-outline bg-surface-container-high col-span-2"
                  />
                  <input
                    value={questionForm.id}
                    onChange={(e) => setQuestionForm({ ...questionForm, id: e.target.value })}
                    placeholder="(Opsiyonel) ID"
                    className="px-3 py-2 rounded border border-outline bg-surface-container-high"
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
                  <button
                    onClick={addQuestion}
                    className="col-span-2 px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                  >
                    Soru Ekle
                  </button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {surveyDraft.questions.map((q, idx) => (
                    <div key={q.id || idx} className="flex justify-between items-start text-sm bg-surface-container p-2 rounded gap-2">
                      <div>
                        <div className="font-medium">{idx + 1}. {q.label}</div>
                        <div className="text-xs text-on-surface-variant">{q.type} {q.required ? '(zorunlu)' : ''}</div>
                        {q.options?.length ? <div className="text-xs text-on-surface-variant">{q.options.join(', ')}</div> : null}
                      </div>
                      <button onClick={() => removeQuestion(idx)} className="text-error text-xs">Sil</button>
                    </div>
                  ))}
                  {!surveyDraft.questions.length && <p className="text-xs text-on-surface-variant">Henüz soru eklenmedi.</p>}
                </div>
              </div>
            </div>
            {surveyConfig?.published && (
              <p className="text-xs text-on-surface-variant mt-3">Yayınlanan anket güncellendiğinde yeni sürüm devreye girecektir.</p>
            )}
          </div>

          <h1 className="text-3xl font-bold text-center mb-8 pb-4 border-b-2 border-outline">
            Doktora Anket Çalışması - Yönetim Paneli
          </h1>

          {loading ? (
            <div className="text-center py-8 text-on-surface dark:text-on-surface-variant">Veriler yükleniyor...</div>
          ) : (
            <>
              <div className="mb-4 text-sm text-on-surface-variant flex justify-between items-center">
                <span>Toplam Katılımcı: <strong>{users.length}</strong></span>
                <span>Onaylı: <strong>{users.filter(u => u.isApproved).length}</strong> | Bekleyen: <strong>{users.filter(u => !u.isApproved).length}</strong></span>
                <span>Anket Tamamlayan: <strong>{users.filter(u => u.survey).length}</strong></span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-surface-container-high/50 border-b border-outline">
                      <th className="text-left p-2 border-b font-semibold">E-posta</th>
                      <th className="text-left p-2 border-b font-semibold">Kullanıcı Tipi</th>
                      <th className="text-left p-2 border-b font-semibold">Grup</th>
                      <th className="text-left p-2 border-b font-semibold">Onay Durumu</th>
                      <th className="text-center p-2 border-b font-semibold">Video Seçim 1</th>
                      <th className="text-center p-2 border-b font-semibold">Video Seçim 2</th>
                      <th className="text-center p-2 border-b font-semibold">Video Seçim 3</th>
                      <th className="text-center p-2 border-b font-semibold">Video Seçim 4</th>
                      <th className="text-center p-2 border-b font-semibold">Video Seçim 5</th>
                      <th className="text-left p-2 border-b font-semibold">Video Sonucu</th>
                      <th className="text-left p-2 border-b font-semibold">Ad Soyad</th>
                      <th className="text-left p-2 border-b font-semibold">Yaş</th>
                      <th className="text-left p-2 border-b font-semibold">Eğitim Durumu</th>
                      <th className="text-left p-2 border-b font-semibold">Gelir Düzeyi</th>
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
                      <th className="text-left p-2 border-b font-semibold">Açık Uçlu</th>
                      <th className="text-left p-2 border-b font-semibold">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.uid} className="hover:bg-surface-container border-b border-outline/30">
                        <td className="p-2 border-b text-xs">{user.email}</td>
                        <td className="p-2 border-b">{user.type}</td>
                        <td className="p-2 border-b">{user.group || '-'}</td>
                        <td className="p-2 border-b">
                          <span
                            className={`font-bold ${user.isApproved ? 'text-primary dark:text-primary-light' : 'text-orange-500'
                              }`}
                          >
                            {user.isApproved ? 'Onaylı' : 'Bekliyor'}
                          </span>
                        </td>
                        <td className="p-2 border-b text-center">{user.choice_1 || '-'}</td>
                        <td className="p-2 border-b text-center">{user.choice_2 || '-'}</td>
                        <td className="p-2 border-b text-center">{user.choice_3 || '-'}</td>
                        <td className="p-2 border-b text-center">{user.choice_4 || '-'}</td>
                        <td className="p-2 border-b text-center">{user.choice_5 || '-'}</td>
                        <td className="p-2 border-b">{user.choice || '-'}</td>
                        <td className="p-2 border-b">{user.survey?.name || '-'}</td>
                        <td className="p-2 border-b">{user.survey?.age || '-'}</td>
                        <td className="p-2 border-b">{user.survey?.education || '-'}</td>
                        <td className="p-2 border-b">{user.survey?.income || '-'}</td>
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
                          const value = user.survey?.answers?.[q.id]
                          const fallback = q.id.startsWith('likert') ? mapLikert(user.survey?.[q.id]) : user.survey?.[q.id]
                          return (
                            <td key={`${user.uid}-${q.id}`} className="p-2 border-b text-center">{value || fallback || '-'}</td>
                          )
                        })}
                        <td className="p-2 border-b">
                          {user.survey && (
                            <button
                              onClick={() => {
                                alert(
                                  `Açık Uçlu Cevaplar:\n\n` +
                                  `Soru 1: ${user.survey.openQuestion1 || '-'}\n\n` +
                                  `Soru 2: ${user.survey.openQuestion2 || '-'}\n\n` +
                                  `Soru 3: ${user.survey.openQuestion3 || '-'}`
                                )
                              }}
                              className="px-3 py-1 bg-primary text-white dark:bg-primary-light dark:text-primary-dark text-xs rounded hover:bg-opacity-90 transition"
                            >
                              Cevaplar
                            </button>
                          )}
                        </td>
                        <td className="p-2 border-b">
                          <button
                            onClick={() => handleToggleApprove(user.uid, !!user.isApproved)}
                            className={`px-3 py-1 text-xs rounded hover:bg-opacity-90 transition ${user.isApproved
         