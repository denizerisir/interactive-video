import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import SurveyBuilder from '../components/SurveyBuilder'
import SurveyResponsesPanel from '../components/SurveyResponsesPanel'
import UserManagementPanel from '../components/UserManagementPanel'
import WelcomeMessagePanel from '../components/WelcomeMessagePanel'
import { useAuth } from '../contexts/AuthContext'
import { useSessionTimeout } from '../hooks/useSessionTimeout.js'
import { logoutUser } from '../services/auth.service.js'
import {
  getSurveyConfig,
  publishSurveyConfig,
  saveSurveyConfig
} from '../services/database.service.js'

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

  useSessionTimeout()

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

  const loadSurveyData = useCallback(async () => {
    setLoading(true)
    try {
      const config = await getSurveyConfig(videoGroupTab)
      if (config) {
        setSurveyConfig(config)
        setSurveyDraft({
          videos: config.videos || [],
          questions: config.questions || [],
          published: !!config.published,
          triggerMode: config.triggerMode || 'test',
          triggerTime: config.triggerTime || 5
        })
      } else {
        setSurveyConfig(null)
        setSurveyDraft({
          videos: [],
          questions: [],
          published: false,
          triggerMode: 'test',
          triggerTime: 5
        })
      }
    } catch (error) {
      console.error(`[AdminPanel] Error loading ${videoGroupTab} survey data:`, error)
    } finally {
      setLoading(false)
    }
  }, [videoGroupTab])

  useEffect(() => {
    if (activeMenu === 'survey') {
      loadSurveyData()
    }
  }, [loadSurveyData, activeMenu, videoGroupTab])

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

  const addVideo = () => {
    if (!videoForm.label.trim()) return
    if (editingVideoIndex === null && !videoForm.url.trim()) return

    const normalizedVideo = normalizeVideo({ ...videoForm, group: videoGroupTab })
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

  if (userData?.group !== 'Admin') {
    return (
      <div className="min-h-screen bg-canvas text-on-surface flex items-center justify-center p-6 font-mono text-xs">
        <div className="p-6 rounded-lg bg-surface border border-surface-border text-center space-y-3">
          <span className="material-symbols-rounded text-3xl text-error">lock</span>
          <p className="font-semibold text-sm">Erişim Yetkisi Bulunmuyor</p>
          <p className="text-on-surface-variant">Bu alana yalnızca yetkili araştırmacılar erişebilir.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas text-on-surface flex flex-col transition-colors">
      <nav className="w-full px-6 py-3.5 flex justify-between items-center border-b border-surface-border bg-surface/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle border border-surface-border transition"
            title={isDark ? 'Açık Mod' : 'Koyu Mod'}
          >
            <span className="material-symbols-rounded text-lg">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-on-surface-variant font-mono">Araştırma Kontrolü</span>
            <h1 className="text-sm font-semibold tracking-tight text-on-surface">Yönetim & Konfigürasyon</h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:block text-right">
            <div className="text-xs font-semibold text-on-surface">{userData?.fullName || 'Yönetici'}</div>
            <div className="text-[11px] font-mono text-on-surface-variant">{userData?.email}</div>
          </div>
          <button
            onClick={() => logoutUser().then(() => navigate('/login'))}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-surface-border hover:bg-error/10 hover:text-error hover:border-error/30 transition flex items-center gap-1.5"
          >
            <span className="material-symbols-rounded text-base">logout</span>
            <span>Çıkış</span>
          </button>
        </div>
      </nav>

      <main className="flex-1 flex overflow-hidden">
        <AdminSidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} navigate={navigate} />

        <section className="flex-1 overflow-y-auto">
          {activeMenu === 'survey' && (
            loading ? (
              <div className="flex items-center justify-center h-full">Anket verileri yükleniyor...</div>
            ) : (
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
                surveyConfig={surveyConfig}
                draggedVideoIndex={draggedVideoIndex}
                handleVideoDragStart={handleVideoDragStart}
                handleVideoDragOver={handleVideoDragOver}
                handleVideoDrop={handleVideoDrop}
              />
            )
          )}

          {activeMenu === 'responses' && (
            <SurveyResponsesPanel />
          )}

          {activeMenu === 'users' && (
            <UserManagementPanel />
          )}

          {activeMenu === 'welcome' && (
            <WelcomeMessagePanel />
          )}
        </section>
      </main>
    </div>
  )
}

export default AdminPanel
