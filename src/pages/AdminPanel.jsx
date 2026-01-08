import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SurveyResponsesPanel from '../components/SurveyResponsesPanel'
import UserManagementPanel from '../components/UserManagementPanel'
import WelcomeMessagePanel from '../components/WelcomeMessagePanel'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { seedTestUsers } from '../scripts/seedTestUsers.js'
import { logoutUser } from '../services/auth.service.js'
import {
  deleteTestUsers,
  deleteVideosByGroup,
  getAllUsers,
  getSurveyConfig,
  getSurveyResponses,
  publishSurveyConfig,
  saveSurveyConfig,
  seedVideosByGroup
} from '../services/database.service.js'

// Sidebar Component
const AdminSidebar = ({ activeMenu, setActiveMenu, navigate }) => {
  return (
    <aside className="w-60 bg-surface-container border-r border-outline overflow-y-auto">
      <div className="p-4 space-y-2">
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

        <button
          onClick={() => setActiveMenu('welcome')}
          className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'welcome'
            ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
            : 'hover:bg-surface-container-high'
            }`}
        >
          <span className="material-symbols-rounded">waving_hand</span>
          <span className="font-medium">Hoş Geldiniz</span>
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
  )
}

// Survey Builder Component
const SurveyBuilder = ({ surveyDraft, videoForm, setVideoForm, videoGroupTab, setVideoGroupTab, normalizeVideo, addVideo, removeVideo, moveVideo, editingVideoIndex, setEditingVideoIndex, questionForm, setQuestionForm, addQuestion, removeQuestion, moveQuestion, editingQuestionIndex, setEditingQuestionIndex, handleSaveDraft, handlePublish, handleSeedVideos, handleDeleteVideos, surveyConfig, draggedVideoIndex, handleVideoDragStart, handleVideoDragOver, handleVideoDrop }) => {
  return (
    <div className="p-6 space-y-4 overflow-y-auto">
      <h2 className="text-2xl font-bold mb-6">Anket Hazırla</h2>

      {/* Builder Content */}
      <div className="border border-outline rounded-lg p-4 bg-surface-container-high/40 space-y-4">
        {/* Save & Publish */}
        <div className="flex gap-2">
          {handleSeedVideos && (
            <button
              onClick={handleSeedVideos}
              className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition flex items-center gap-2"
            >
              <span className="material-symbols-rounded text-base">video_library</span>
              Test Video Verisi Ekle
            </button>
          )}
          {handleDeleteVideos && (
            <button
              onClick={handleDeleteVideos}
              className="px-3 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition flex items-center gap-2"
            >
              <span className="material-symbols-rounded text-base">delete_sweep</span>
              Test Video Verisi Sil
            </button>
          )}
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

        {/* Tabs */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="material-symbols-rounded text-primary">admin_panel_settings</span>
            <h3 className="text-sm font-semibold text-primary dark:text-primary-light">Admin Grubu Anketi</h3>
          </div>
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

        {/* Layout per tab */}
        {videoGroupTab === 'Tümü' ? (
          <div className="space-y-4">
            <h3 className="font-medium">Ortak Sorular (Tümü)</h3>

            <div className="space-y-3 bg-surface-container p-4 rounded border border-outline">
              <div className="grid md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">Soru ID (opsiyonel)</label>
                  <input
                    value={questionForm.id}
                    onChange={(e) => setQuestionForm({ ...questionForm, id: e.target.value })}
                    placeholder="Örn: q_123"
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">Soru Başlığı</label>
                  <input
                    value={questionForm.label}
                    onChange={(e) => setQuestionForm({ ...questionForm, label: e.target.value })}
                    placeholder="Soru başlığı"
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-3 items-end">
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">Tip</label>
                  <select
                    value={questionForm.type}
                    onChange={(e) => setQuestionForm({ ...questionForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="multitext">MultiText</option>
                    <option value="select">Select</option>
                    <option value="dropdown">Dropdown</option>
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs text-on-surface-variant">Seçenekler (select/dropdown için, virgülle)</label>
                  <input
                    value={questionForm.options}
                    onChange={(e) => setQuestionForm({ ...questionForm, options: e.target.value })}
                    placeholder="Örn: A,B,C"
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={!!questionForm.required}
                  onChange={(e) => setQuestionForm({ ...questionForm, required: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-sm">Zorunlu</span>
                <span className="ml-auto text-xs text-on-surface-variant">{editingQuestionIndex !== null ? 'Düzenleme' : 'Yeni soru'}</span>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <button
                  onClick={addQuestion}
                  className="w-full px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                >
                  {editingQuestionIndex !== null ? 'Soruyu Güncelle' : 'Soru Ekle'}
                </button>
                {editingQuestionIndex !== null && (
                  <button
                    onClick={() => {
                      setEditingQuestionIndex(null)
                      setQuestionForm({ id: '', label: '', type: 'text', options: '', required: true })
                    }}
                    className="w-full px-3 py-2 border border-outline rounded hover:bg-surface-container-high transition"
                  >
                    İptal
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {surveyDraft.questions.map((q, idx) => (
                <div key={idx} className="text-sm bg-surface-container p-3 rounded border border-outline/40">
                  <div className="flex justify-between items-center gap-2">
                    <div className="flex-1">
                      <span className="font-medium block">{q.label}</span>
                      <span className="text-xs text-on-surface-variant">ID: {q.id}</span>
                      <div className="flex flex-wrap gap-2 mt-1 text-xs">
                        <span className="px-2 py-0.5 rounded bg-outline/40">{q.type}</span>
                        <span className={`px-2 py-0.5 rounded ${q.required ? 'bg-primary/20 text-primary' : 'bg-outline/30 text-on-surface-variant'}`}>{q.required ? 'Zorunlu' : 'Opsiyonel'}</span>
                        {q.options && q.options.length > 0 && (
                          <span className="px-2 py-0.5 rounded bg-secondary/20 text-secondary">
                            Seçenekler: {Array.isArray(q.options) ? q.options.join(', ') : q.options}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => moveQuestion(idx, -1)}
                        className="text-xs px-2 py-1 bg-outline/50 rounded"
                        disabled={idx === 0}
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => moveQuestion(idx, 1)}
                        className="text-xs px-2 py-1 bg-outline/50 rounded"
                        disabled={idx === surveyDraft.questions.length - 1}
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => {
                          setEditingQuestionIndex(idx)
                          setQuestionForm({
                            id: q.id || '',
                            label: q.label || '',
                            type: q.type || 'text',
                            options: Array.isArray(q.options) ? q.options.join(',') : (q.options || ''),
                            required: q.required !== false,
                          })
                        }}
                        className="text-xs px-2 py-1 bg-outline/60 rounded"
                      >
                        Düzenle
                      </button>
                      <button
                        onClick={() => removeQuestion(idx)}
                        className="text-error text-xs px-2 py-1"
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="font-medium">Videolar - {videoGroupTab} Grubu</h3>

            <div className="space-y-3 bg-surface-container p-4 rounded border border-outline">
              <div className="text-xs text-on-surface-variant mb-2">
                Grup: <span className="font-semibold text-on-surface">{videoGroupTab}</span>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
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
              </div>

              <div className="space-y-1">
                <label className="text-xs text-on-surface-variant">Genel Soru</label>
                <input
                  value={videoForm.generalQuestion}
                  onChange={(e) => setVideoForm({ ...videoForm, generalQuestion: e.target.value })}
                  placeholder="Genel soru"
                  className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">1. Soru</label>
                  <input
                    value={videoForm.question1}
                    onChange={(e) => setVideoForm({ ...videoForm, question1: e.target.value })}
                    placeholder="1. soru"
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">1. Soru Sonraki Video</label>
                  <select
                    value={videoForm.nextVideo1}
                    onChange={(e) => setVideoForm({ ...videoForm, nextVideo1: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  >
                    <option value="">Seçiniz...</option>
                    {surveyDraft.videos
                      .filter(v => v.group === videoGroupTab)
                      .map((v, i) => (
                        <option key={i} value={v.label}>
                          {v.label}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">2. Soru</label>
                  <input
                    value={videoForm.question2}
                    onChange={(e) => setVideoForm({ ...videoForm, question2: e.target.value })}
                    placeholder="2. soru"
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">2. Soru Sonraki Video</label>
                  <select
                    value={videoForm.nextVideo2}
                    onChange={(e) => setVideoForm({ ...videoForm, nextVideo2: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  >
                    <option value="">Seçiniz...</option>
                    {surveyDraft.videos
                      .filter(v => v.group === videoGroupTab)
                      .map((v, i) => (
                        <option key={i} value={v.label}>
                          {v.label}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={addVideo}
                  className="flex-1 px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition"
                >
                  {editingVideoIndex !== null ? 'Videoyu Güncelle' : 'Video Ekle'}
                </button>
                {editingVideoIndex !== null && (
                  <button
                    onClick={() => {
                      setEditingVideoIndex(null)
                      setVideoForm({ label: '', url: '', group: videoGroupTab, generalQuestion: '', question1: '', nextVideo1: '', question2: '', nextVideo2: '' })
                    }}
                    className="px-3 py-2 bg-outline text-on-surface rounded hover:bg-outline/70 transition"
                  >
                    İptal
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {surveyDraft.videos
                .map((v, i) => ({ v, i }))
                .filter(item => item.v.group === videoGroupTab)
                .map((item, idx, arr) => (
                  <div
                    key={item.i}
                    draggable
                    onDragStart={() => handleVideoDragStart(item.i)}
                    onDragOver={handleVideoDragOver}
                    onDrop={() => handleVideoDrop(item.i)}
                    className={`text-sm bg-surface-container p-3 rounded border border-outline/40 cursor-move transition ${draggedVideoIndex === item.i ? 'opacity-50 border-primary' : ''
                      }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex-1">
                        <span className="font-medium block">{idx + 1}. {item.v.label}</span>
                        <span className={`text-xs px-2 py-0.5 rounded inline-block mt-1 ${item.v.group === 'Kontrol' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' :
                          item.v.group === 'Deney' ? 'bg-green-500/20 text-green-600 dark:text-green-400' :
                            'bg-gray-500/20 text-gray-600 dark:text-gray-400'
                          }`}>
                          {item.v.group || 'Kontrol'}
                        </span>

                        <div className="text-xs text-on-surface-variant mt-2 space-y-1">
                          {item.v.generalQuestion && (
                            <div>
                              <span className="text-on-surface-variant">Genel Soru:</span>
                              <span className="ml-1">{item.v.generalQuestion}</span>
                            </div>
                          )}
                          {item.v.question1 && (
                            <div>
                              <span className="text-on-surface-variant">1. Soru:</span>
                              <span className="ml-1">{item.v.question1}</span>
                              {item.v.nextVideo1 && <span className="ml-2">→ {item.v.nextVideo1}</span>}
                            </div>
                          )}
                          {item.v.question2 && (
                            <div>
                              <span className="text-on-surface-variant">2. Soru:</span>
                              <span className="ml-1">{item.v.question2}</span>
                              {item.v.nextVideo2 && <span className="ml-2">→ {item.v.nextVideo2}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => moveVideo(idx, -1)}
                          className="text-xs px-2 py-1 bg-outline/50 rounded"
                          disabled={idx === 0}
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => moveVideo(idx, 1)}
                          className="text-xs px-2 py-1 bg-outline/50 rounded"
                          disabled={idx === arr.length - 1}
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => {
                            setEditingVideoIndex(item.i)
                            setVideoForm(normalizeVideo(item.v))
                          }}
                          className="text-xs px-2 py-1 bg-outline/60 rounded"
                        >
                          Düzenle
                        </button>
                        <button
                          onClick={() => removeVideo(item.i)}
                          className="text-error text-xs px-2 py-1"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {surveyConfig?.published && (
          <p className="text-xs text-on-surface-variant">Yayınlanan anket güncellendiğinde yeni sürüm devreye girecektir.</p>
        )}
      </div>
    </div>
  )
}

// Main AdminPanel Component
const AdminPanel = ({ toggleTheme, isDark }) => {
  const { userData } = useAuth()
  const navigate = useNavigate()
  const [activeMenu, setActiveMenu] = useState('survey')
  const [loading, setLoading] = useState(true)
  const [videoGroupTab, setVideoGroupTab] = useState('Tümü')

  // Survey state
  const [surveyDraft, setSurveyDraft] = useState({ videos: [], questions: [], published: false, triggerMode: 'test', triggerTime: 5 })
  const [surveyConfig, setSurveyConfig] = useState(null)
  const [videoForm, setVideoForm] = useState({ label: '', url: '', group: 'Kontrol', generalQuestion: '', question1: '', nextVideo1: '', question2: '', nextVideo2: '' })
  const [questionForm, setQuestionForm] = useState({ id: '', label: '', type: 'text', options: '', required: true })
  const [editingVideoIndex, setEditingVideoIndex] = useState(null)
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null)
  const [draggedVideoIndex, setDraggedVideoIndex] = useState(null)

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

  useEffect(() => {
    if (videoGroupTab !== 'Tümü') {
      setVideoForm(prev => ({ ...prev, group: videoGroupTab }))
    }
  }, [videoGroupTab])

  // Other states
  const [users, setUsers] = useState([])
  const [responses, setResponses] = useState([])

  useSessionTimeout()

  const loadAllData = useCallback(async () => {
    setLoading(true)
    try {
      // Tüm üç grubu paralel olarak yükle
      const [allUsers, configTumu, configKontrol, configDeney, resp] = await Promise.all([
        getAllUsers(),
        getSurveyConfig('Tümü'),
        getSurveyConfig('Kontrol'),
        getSurveyConfig('Deney'),
        getSurveyResponses(),
      ])
      setUsers(allUsers || [])
      setResponses(resp || [])

      // Mevcut sekmeden config'i al
      let activeConfig, videos, questions

      if (videoGroupTab === 'Tümü') {
        activeConfig = configTumu
        videos = activeConfig?.videos || []
        questions = activeConfig?.questions || []
      } else if (videoGroupTab === 'Kontrol') {
        activeConfig = configKontrol
        videos = activeConfig?.videos || []
        questions = []
      } else {
        activeConfig = configDeney
        videos = activeConfig?.videos || []
        questions = []
      }

      if (activeConfig) {
        setSurveyConfig(activeConfig)
        setSurveyDraft({
          videos,
          questions,
          published: !!activeConfig.published,
          triggerMode: activeConfig.triggerMode || 'test',
          triggerTime: activeConfig.triggerTime || 5
        })
      } else {
        // Hiçbir config yoksa boş draft
        setSurveyDraft({
          videos: [],
          questions: videoGroupTab === 'Tümü' ? [] : [],
          published: false,
          triggerMode: 'test',
          triggerTime: 5
        })
      }
    } catch (error) {
      // Error loading data
    } finally {
      setLoading(false)
    }
  }, [videoGroupTab])

  useEffect(() => {
    loadAllData()
  }, [loadAllData, videoGroupTab])

  const normalizeVideo = (v) => {
    if (!v) return { label: '', url: '', group: 'Kontrol', generalQuestion: '', question1: '', nextVideo1: '', question2: '', nextVideo2: '' }
    return {
      label: v.label || '',
      url: v.url || '',
      group: v.group || 'Kontrol',
      generalQuestion: v.generalQuestion || '',
      question1: v.question1 || '',
      nextVideo1: v.nextVideo1 || '',
      question2: v.question2 || '',
      nextVideo2: v.nextVideo2 || '',
    }
  }

  const migrateVideosToGroups = (videos) => {
    if (!Array.isArray(videos)) return []
    const result = []
    videos.forEach(v => {
      if (!v.group || v.group === 'Tümü') {
        result.push({ ...v, group: 'Kontrol' })
        result.push({ ...v, group: 'Deney' })
      } else {
        result.push({ ...v })
      }
    })
    return result
  }

  const addVideo = () => {
    if (!videoForm.label.trim()) return
    if (editingVideoIndex === null && !videoForm.url.trim()) return

    const normalizedVideo = normalizeVideo({ ...videoForm, group: videoGroupTab })
    // Grup alanını aktif tabdan ayarla - Tümü sekmesinde kaydedilen videolar "Tümü" olarak kalmalı
    normalizedVideo.group = videoGroupTab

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
    setVideoForm({ label: '', url: '', group: videoGroupTab, generalQuestion: '', question1: '', nextVideo1: '', question2: '', nextVideo2: '' })
  }

  const removeVideo = (idx) => {
    setSurveyDraft(prev => ({ ...prev, videos: prev.videos.filter((_, i) => i !== idx) }))
    if (editingVideoIndex === idx) {
      setEditingVideoIndex(null)
      setVideoForm({ label: '', url: '', group: videoGroupTab, generalQuestion: '', question1: '', nextVideo1: '', question2: '', nextVideo2: '' })
    }
  }

  const handleDeleteResponse = async (idx) => {
    try {
      const responseToDelete = responses[idx]
      const userRef = responseToDelete.userRef || responseToDelete.uid
      const responseId = responseToDelete.id || responseToDelete.responseId

      // Firestore'dan yanıtı sil
      const db = (await import('firebase/firestore')).getFirestore()
      const { doc, deleteDoc } = await import('firebase/firestore')
      await deleteDoc(doc(db, 'users', userRef, 'responses', responseId))

      // State'i güncelle
      setResponses(prev => prev.filter((_, i) => i !== idx))
    } catch (error) {
      /* Error deleting response */
    }
  }

  const moveVideo = (groupIdx, direction) => {
    setSurveyDraft(prev => {
      const grouped = prev.videos.map((v, i) => ({ v, i })).filter(item => item.v.group === videoGroupTab)
      const current = grouped[groupIdx]
      const target = grouped[groupIdx + direction]
      if (!current || !target) return prev
      const arr = [...prev.videos]
      const temp = arr[current.i]
      arr[current.i] = arr[target.i]
      arr[target.i] = temp
      return { ...prev, videos: arr }
    })
  }

  const addQuestion = () => {
    if (!questionForm.label.trim()) return

    const id = questionForm.id?.trim() || `q_${Date.now()}`
    const options = ['select', 'dropdown'].includes(questionForm.type)
      ? (questionForm.options || '')
        .split(',')
        .map(o => o.trim())
        .filter(Boolean)
      : []

    const newQuestion = {
      ...questionForm,
      id,
      options,
    }

    if (editingQuestionIndex !== null) {
      setSurveyDraft(prev => {
        const arr = [...prev.questions]
        arr[editingQuestionIndex] = newQuestion
        return { ...prev, questions: arr }
      })
      setEditingQuestionIndex(null)
    } else {
      if (surveyDraft.questions.some(q => q.id === newQuestion.id)) {
        alert('Bu soru ID\'si zaten var')
        return
      }
      setSurveyDraft(prev => ({ ...prev, questions: [...prev.questions, newQuestion] }))
    }

    setQuestionForm({ id: '', label: '', type: 'text', options: '', required: true })
  }

  const removeQuestion = (idx) => {
    setSurveyDraft(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== idx) }))
    if (editingQuestionIndex === idx) {
      setEditingQuestionIndex(null)
      setQuestionForm({ id: '', label: '', type: 'text', options: '', required: true })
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

  const handleSaveDraft = async () => {
    try {
      await saveSurveyConfig(surveyDraft, videoGroupTab)
      alert(`${videoGroupTab} grubu taslağı kaydedildi`)
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  const handlePublish = async () => {
    try {
      await publishSurveyConfig(surveyDraft, videoGroupTab)
      alert(`${videoGroupTab} grubu anketi yayınlandı`)
      setSurveyConfig(surveyDraft)
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  const handleSeedTestUsers = async () => {
    if (!window.confirm('20 test kullanıcısı eklemek istediğinize emin misiniz?')) return

    setLoading(true)
    try {
      await seedTestUsers()
      alert('Test kullanıcıları başarıyla eklendi!')
      await loadAllData()
    } catch (error) {
      alert('Hata: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteTestUsers = async () => {
    if (!window.confirm('@videodeney.com uzantılı tüm kullanıcıları silmek istediğinize emin misiniz?')) return

    setLoading(true)
    try {
      const deletedCount = await deleteTestUsers()
      alert(`${deletedCount} test kullanıcısı silindi!`)
      await loadAllData()
    } catch (error) {
      alert('Hata: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSeedVideos = async () => {
    if (!window.confirm('Kontrol Grubu ve Deney Grubu için örnek videoları eklemek istediğinize emin misiniz?')) return

    setLoading(true)
    try {
      const result = await seedVideosByGroup()
      alert(`✅ Videoları seed ettim!\n\nKontrol Grubu: ${result.kontrolVideos.length} video\nDeney Grubu: ${result.deneyVideos.length} video`)
      await loadAllData()
    } catch (error) {
      alert('Hata: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteVideos = async () => {
    if (!window.confirm('Kontrol Grubu ve Deney Grubu tüm videoları silmek istediğinize emin misiniz?')) return

    setLoading(true)
    try {
      await deleteVideosByGroup()
      alert('✅ Test videoları silindi!')
      await loadAllData()
    } catch (error) {
      alert('Hata: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  if (userData?.group !== 'Admin') {
    return <div className="p-6">Erişim Reddedildi</div>
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface dark:text-white flex flex-col">
      {/* App Bar */}
      <nav className={`fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center ${isDark ? 'bg-black/40' : 'bg-gray-100'}`}>
        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-full transition ${isDark
              ? 'bg-primary-dark/30 text-primary-light'
              : 'bg-primary/20 text-primary'
              }`}
          >
            <span className="material-symbols-rounded">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <h1 className="text-xl font-bold text-primary dark:text-primary-light">Admin Panel</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-sm font-medium">{userData?.fullName || 'Admin'}</div>
            <div className="text-xs text-on-surface-variant">{userData?.email}</div>
          </div>
          <button
            onClick={() => logoutUser().then(() => navigate('/login'))}
            className="px-4 py-2 bg-error text-white rounded hover:bg-opacity-90 transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded text-base">logout</span>
            Çıkış Yap
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 pt-20 flex overflow-hidden">
        <AdminSidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} navigate={navigate} />

        <section className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="text-on-surface-variant mb-4">Veriler yükleniyor...</div>
              </div>
            </div>
          ) : (
            <>
              {activeMenu === 'survey' && (
                <SurveyBuilder
                  surveyDraft={surveyDraft}
                  videoForm={videoForm}
                  setVideoForm={setVideoForm}
                  videoGroupTab={videoGroupTab}
                  setVideoGroupTab={setVideoGroupTab}
                  normalizeVideo={normalizeVideo}
                  addVideo={addVideo}
                  removeVideo={removeVideo}
                  moveVideo={moveVideo}
                  editingVideoIndex={editingVideoIndex}
                  setEditingVideoIndex={setEditingVideoIndex}
                  questionForm={questionForm}
                  setQuestionForm={setQuestionForm}
                  addQuestion={addQuestion}
                  removeQuestion={removeQuestion}
                  moveQuestion={moveQuestion}
                  editingQuestionIndex={editingQuestionIndex}
                  setEditingQuestionIndex={setEditingQuestionIndex}
                  handleSaveDraft={handleSaveDraft}
                  handlePublish={handlePublish}
                  handleSeedVideos={handleSeedVideos}
                  handleDeleteVideos={handleDeleteVideos}
                  surveyConfig={surveyConfig}
                  loadAllData={loadAllData}
                  handleSeedTestUsers={handleSeedTestUsers}
                  handleDeleteTestUsers={handleDeleteTestUsers}
                  draggedVideoIndex={draggedVideoIndex}
                  handleVideoDragStart={handleVideoDragStart}
                  handleVideoDragOver={handleVideoDragOver}
                  handleVideoDrop={handleVideoDrop}
                />
              )}

              {activeMenu === 'responses' && (
                <SurveyResponsesPanel
                  responses={responses}
                  users={users}
                  surveyConfig={surveyConfig}
                  onRefresh={loadAllData}
                  onDeleteResponse={handleDeleteResponse}
                />
              )}

              {activeMenu === 'users' && (
                <UserManagementPanel
                  users={users}
                  setUsers={setUsers}
                  loadAllData={loadAllData}
                  handleSeedTestUsers={handleSeedTestUsers}
                  handleDeleteTestUsers={handleDeleteTestUsers}
                />
              )}

              {activeMenu === 'welcome' && (
                <WelcomeMessagePanel onRefresh={loadAllData} />
              )}
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default AdminPanel
