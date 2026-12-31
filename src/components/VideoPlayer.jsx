import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getSurveyConfig, recordChoice, resetUserProgress, saveVideoProgress } from '../services/database.service.js'
import { normalizeVideoUrl } from '../utils/demographics.js'
import { triggerHaptic } from '../utils/haptics.js'
import { shouldTriggerDecisionMenu } from '../utils/videoLogic.js'

const SurveyForm = lazy(() => import('./SurveyForm'))

const VideoPlayer = ({ selectedGroup, onBack }) => {
  const { currentUser, userData, refreshUserData } = useAuth()
  const navigate = useNavigate()

  // Video progress tracking
  const [currentStage, setCurrentStage] = useState(0)
  const [catCount, setCatCount] = useState(0)
  const [dogCount, setDogCount] = useState(0)
  const [finalResult, setFinalResult] = useState(null)

  // UI state
  const [showMenu, setShowMenu] = useState(false)
  const [showFinal, setShowFinal] = useState(false)
  const [showSurvey, setShowSurvey] = useState(false)
  const [surveyCompleted, setSurveyCompleted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showRestartDialog, setShowRestartDialog] = useState(false)
  const [showResumeDialog, setShowResumeDialog] = useState(false)
  const [mediaError, setMediaError] = useState(false)

  // Video duration (currentTime updates progress bar directly via ref to avoid re-renders)
  const [videoDuration, setVideoDuration] = useState(0)

  // Survey data
  const [surveyData, setSurveyData] = useState({})
  const [surveyStageCount, setSurveyStageCount] = useState(1)

  // Dynamic survey/video config
  const [videoStages, setVideoStages] = useState(5)
  const [dynamicVideos, setDynamicVideos] = useState([])
  const [useDynamicVideos, setUseDynamicVideos] = useState(false)
  const [choiceMade, setChoiceMade] = useState(false)
  const [surveyConfig, setSurveyConfig] = useState(null)

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const videoRef = useRef(null)
  const containerRef = useRef(null)
  const progressBarRef = useRef(null)
  const playPromiseRef = useRef(null)
  const triggeredStageRef = useRef(null)
  const fallbackAttemptedRef = useRef(false)
  const TOTAL_STAGES = videoStages + surveyStageCount

  const toggleMute = useCallback(() => {
    triggerHaptic(15)
    if (videoRef.current) {
      const nextMuted = !videoRef.current.muted
      videoRef.current.muted = nextMuted
      setIsMuted(nextMuted)
    }
  }, [])

  const handleVolumeChange = useCallback((e) => {
    const val = parseFloat(e.target.value)
    setVolume(val)
    if (videoRef.current) {
      videoRef.current.volume = val
      videoRef.current.muted = val === 0
      setIsMuted(val === 0)
    }
  }, [])

  const safePlay = useCallback(async () => {
    const video = videoRef.current
    if (!video) return
    try {
      const p = video.play()
      if (p !== undefined) {
        playPromiseRef.current = p
        await p
        playPromiseRef.current = null
      }
    } catch (err) {
      playPromiseRef.current = null
      if (err.name !== 'AbortError') {
        console.warn('[VideoPlayer] Play interrupted/error:', err?.message || err)
      }
    }
  }, [])

  const safePause = useCallback(async () => {
    const video = videoRef.current
    if (!video) return
    if (playPromiseRef.current) {
      try {
        await playPromiseRef.current
      } catch {
        // play promise error absorbed
      }
    }
    try {
      video.pause()
    } catch (err) {
      console.warn('[VideoPlayer] Pause error:', err?.message || err)
    }
  }, [])

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const userGroup = userData?.group

        // Admin için selectedGroup kullan, normal kullanıcılar için userGroup
        const effectiveGroup = userGroup === 'Admin' && selectedGroup ? selectedGroup : userGroup

        // Gruba özel video yapılandırmasını ve ortak (Tümü) anket sorularını paralel yükle
        const [cfg, questionsCfg] = await Promise.all([
          getSurveyConfig(effectiveGroup),
          getSurveyConfig('Tümü'),
        ])

        // Config'i birleştir - videolar seçilen gruptan, sorular Tümü'nden
        const mergedConfig = {
          ...(cfg || {}),
          published: Boolean(cfg?.published || questionsCfg?.published),
          questionsPublished: Boolean(questionsCfg?.published),
          questions: questionsCfg?.questions || [],
        }

        setSurveyConfig(mergedConfig)

        if (cfg?.published && Array.isArray(cfg.videos) && cfg.videos.length) {
          setDynamicVideos(cfg.videos)
          setVideoStages(cfg.videos.length)
          setUseDynamicVideos(true)
        } else {
          setDynamicVideos([])
          setVideoStages(5)
          setUseDynamicVideos(false)
        }
      } catch {
        setSurveyConfig({ videos: [], questions: [], published: false })
        setDynamicVideos([])
        setVideoStages(5)
        setUseDynamicVideos(false)
      }
    }
    if (userData) {
      loadConfig()
    }
  }, [userData, selectedGroup])  // Sayfa yüklendiğinde, eğer devam edebilecek bir video session varsa dialogu göster
  useEffect(() => {
    if (userData?.videoProgress) {
      const { currentStage, status } = userData.videoProgress
      // Eğer tamamlandıysa (status = completed), restart seçeneğini göster
      if (status === 'completed') {
        setShowRestartDialog(true)
      }
      // Eğer yarıda kalmışsa (status = in-progress), resume seçeneğini göster
      else if (status === 'in-progress' && currentStage > 0) {
        setShowResumeDialog(true)
      }
    } else if (userData?.choice) {
      // Eski format (tamamlanan) - restart göster
      setShowRestartDialog(true)
    }
  }, [userData, videoStages])

  const handleStart = async () => {
    triggerHaptic(25)
    if (userData?.choice && !showRestartDialog) {
      setShowRestartDialog(true)
      return
    }

    setIsPlaying(true)
    setShowRestartDialog(false)
    setChoiceMade(false)
    if (useDynamicVideos && dynamicVideos.length > 0) {
      playVideoByIndex(0)
    } else {
      playVideo('intro')
    }
  }

  const confirmRestart = async () => {
    if (currentUser) {
      await resetUserProgress(currentUser.uid)
      refreshUserData?.(currentUser.uid)
    }
    triggeredStageRef.current = null
    fallbackAttemptedRef.current = false
    setMediaError(false)
    if (progressBarRef.current) progressBarRef.current.style.width = '0%'
    setCurrentStage(0)
    setCatCount(0)
    setDogCount(0)
    setShowMenu(false)
    setShowFinal(false)
    setShowSurvey(false)
    setSurveyCompleted(false)
    setIsPlaying(true)
    setChoiceMade(false)
    setFinalResult(null)
    setShowRestartDialog(false)
    setSurveyData({})
    if (useDynamicVideos && dynamicVideos.length > 0) {
      playVideoByIndex(0)
    } else {
      playVideo('intro')
    }
  }

  const handleResumeFromProgress = () => {
    // Kaydedilen ilerlemeden devam et
    if (userData?.videoProgress && videoRef.current) {
      const { currentStage: savedStage, catCount: savedCat, dogCount: savedDog, finalResult: savedResult, status } = userData.videoProgress

      // Eğer anket tamamlanmışsa, direkt final sayfaya git
      if (status === 'completed' && savedResult) {
        setCurrentStage(savedStage)
        setCatCount(savedCat)
        setDogCount(savedDog)
        setFinalResult(savedResult)
        setSurveyCompleted(true)
        setShowResumeDialog(false)
        setShowFinal(true)
        setIsPlaying(false)
        return
      }

      // State'i güncelle
      triggeredStageRef.current = savedStage
      fallbackAttemptedRef.current = false
      setMediaError(false)
      setCurrentStage(savedStage)
      setCatCount(savedCat)
      setDogCount(savedDog)
      if (savedResult) setFinalResult(savedResult)
      setShowResumeDialog(false)
      setIsPlaying(true)
      setChoiceMade(false)

      // Video sahnesini güvenli yükle (menü açık olacağından oynatma başlatılmaz)
      const targetSrc = getVideoSrc(savedStage)
      if (videoRef.current.src !== targetSrc && !videoRef.current.src.endsWith(targetSrc)) {
        videoRef.current.src = targetSrc
        videoRef.current.load()
      }
      setShowMenu(true) // Seçim menüsünü göster
    }
  }

  const handleRestartFromProgress = async () => {
    // Baştan başla
    if (currentUser) {
      await resetUserProgress(currentUser.uid)
      refreshUserData?.(currentUser.uid)
    }
    triggeredStageRef.current = null
    fallbackAttemptedRef.current = false
    setMediaError(false)
    if (progressBarRef.current) progressBarRef.current.style.width = '0%'
    setCurrentStage(0)
    setCatCount(0)
    setDogCount(0)
    setShowMenu(false)
    setShowFinal(false)
    setShowSurvey(false)
    setSurveyCompleted(false)
    setIsPlaying(true)
    setChoiceMade(false)
    setFinalResult(null)
    setShowResumeDialog(false)
    setSurveyData({})
    if (useDynamicVideos && dynamicVideos.length > 0) {
      playVideoByIndex(0)
    } else {
      playVideo('intro')
    }
  }

  const getVideoSrc = useCallback((typeOrIdx) => {
    if (typeof typeOrIdx === 'number') {
      const v = dynamicVideos[typeOrIdx]
      return normalizeVideoUrl(v?.url, typeOrIdx)
    }

    if (useDynamicVideos && dynamicVideos.length) {
      if (typeof typeOrIdx === 'string' && (typeOrIdx.startsWith('http') || typeOrIdx.startsWith('/') || typeOrIdx.endsWith('.mp4'))) {
        return normalizeVideoUrl(typeOrIdx, 0)
      }
      const found = dynamicVideos.find(v => v.label === typeOrIdx)
      if (found) {
        return normalizeVideoUrl(found.url, 0)
      }
      return normalizeVideoUrl(dynamicVideos[0]?.url, 0)
    }

    const videoMap = {
      intro: '/videos/video-sky.mp4',
      cat: '/videos/video-cat.mp4',
      dog: '/videos/video-dog.mp4',
      cat2: '/videos/video-cat-2.mp4',
      dog2: '/videos/video-dog-2.mp4',
    }
    return videoMap[typeOrIdx] || normalizeVideoUrl(typeOrIdx, 0)
  }, [dynamicVideos, useDynamicVideos])

  const loadAndPlaySrc = useCallback((targetSrc) => {
    if (!videoRef.current) return
    fallbackAttemptedRef.current = false
    setMediaError(false)
    if (progressBarRef.current) progressBarRef.current.style.width = '0%'
    if (videoRef.current.src !== targetSrc && !videoRef.current.src.endsWith(targetSrc)) {
      videoRef.current.src = targetSrc
      videoRef.current.load()
    }
    safePlay()
  }, [safePlay])

  const playVideo = useCallback((type) => {
    loadAndPlaySrc(getVideoSrc(type))
  }, [getVideoSrc, loadAndPlaySrc])

  const playVideoByIndex = useCallback((idx) => {
    loadAndPlaySrc(getVideoSrc(idx))
  }, [getVideoSrc, loadAndPlaySrc])

  // Pre-buffering URLs calculation for upcoming branches (zero-lag transition)
  const upcomingPreloadUrls = useMemo(() => {
    if (currentStage >= videoStages) return []
    const urls = []
    if (useDynamicVideos && dynamicVideos.length > 0) {
      const currentVideo = dynamicVideos[currentStage]
      if (currentVideo?.nextVideo1) {
        const found1 = dynamicVideos.find(v => v.label === currentVideo.nextVideo1)
        if (found1?.url) urls.push(normalizeVideoUrl(found1.url, 0))
      }
      if (currentVideo?.nextVideo2) {
        const found2 = dynamicVideos.find(v => v.label === currentVideo.nextVideo2)
        if (found2?.url) urls.push(normalizeVideoUrl(found2.url, 0))
      }
      if (urls.length === 0 && currentStage + 1 < dynamicVideos.length) {
        const nextV = dynamicVideos[currentStage + 1]
        if (nextV?.url) urls.push(normalizeVideoUrl(nextV.url, currentStage + 1))
      }
    } else {
      const nextStage = currentStage + 1
      if (nextStage < videoStages) {
        urls.push(getVideoSrc(nextStage % 2 === 0 ? 'cat2' : 'cat'))
        urls.push(getVideoSrc(nextStage % 2 === 0 ? 'dog2' : 'dog'))
      }
    }
    return [...new Set(urls.filter(Boolean))]
  }, [currentStage, videoStages, useDynamicVideos, dynamicVideos, getVideoSrc])

  const makeChoice = useCallback(async (choice) => {
    triggerHaptic(20)
    const newStage = currentStage + 1
    const newCatCount = catCount + (choice === 'Kedi' ? 1 : 0)
    const newDogCount = dogCount + (choice === 'Köpek' ? 1 : 0)

    let newFinalResult = null
    if (newStage === videoStages) {
      if (newCatCount > newDogCount) newFinalResult = 'Kedi İnsanı'
      else if (newDogCount > newCatCount) newFinalResult = 'Köpek İnsanı'
      else newFinalResult = 'Kararsız'
    }

    if (currentUser) {
      await recordChoice(currentUser.uid, newStage, choice, newFinalResult)

      // Video ilerleme bilgisini kaydet
      const status = newStage === videoStages ? 'completed' : 'in-progress'
      await saveVideoProgress(currentUser.uid, {
        currentStage: newStage,
        catCount: newCatCount,
        dogCount: newDogCount,
        finalResult: newFinalResult,
        status,
      })
    }

    setCurrentStage(newStage)
    setCatCount(newCatCount)
    setDogCount(newDogCount)
    setShowMenu(false)
    setChoiceMade(true)
    triggeredStageRef.current = null
    setShowFinal(newStage === videoStages)
    setShowSurvey(false)
    setFinalResult(newFinalResult)

    if (newStage < videoStages) {
      if (useDynamicVideos) {
        // Seçime göre ilgili videoya git
        const nextVideoLabel = choice
        const nextVideoIndex = dynamicVideos.findIndex(v => v.label === nextVideoLabel)
        if (nextVideoIndex !== -1) {
          playVideoByIndex(nextVideoIndex)
        } else {
          // Fallback: eğer label bulunamazsa, next index'e git
          playVideoByIndex(newStage)
        }
      } else {
        const videoType = choice === 'Kedi'
          ? (newStage % 2 === 0 ? 'cat2' : 'cat')
          : (newStage % 2 === 0 ? 'dog2' : 'dog')
        playVideo(videoType)
      }
    }
  }, [currentStage, catCount, dogCount, currentUser, videoStages, playVideo, playVideoByIndex, useDynamicVideos, dynamicVideos])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleTimeUpdate = () => {
      if (!video.duration || isNaN(video.duration)) return

      // DOM ref üzerinden doğrudan progress bar güncelle (oynatma sırasında re-render yok)
      if (progressBarRef.current) {
        const pct = Math.min(100, Math.max(0, (video.currentTime / video.duration) * 100))
        progressBarRef.current.style.width = `${pct}%`
      }

      // Bu aşamada karar menüsü zaten tetiklendiyse tekrar açma
      if (triggeredStageRef.current === currentStage) return

      const triggerMode = dynamicVideos[currentStage]?.triggerMode || surveyConfig?.triggerMode || 'test'
      const triggerTime = dynamicVideos[currentStage]?.triggerTime || surveyConfig?.triggerTime || 5

      const shouldShowMenu = shouldTriggerDecisionMenu({
        triggerMode,
        triggerTime,
        currentTime: video.currentTime,
        duration: video.duration,
      })

      if (shouldShowMenu && !showMenu && currentStage < videoStages && isPlaying) {
        triggeredStageRef.current = currentStage
        setShowMenu(true)
      }
    }

    const handleLoadedMetadata = () => {
      setVideoDuration(video.duration)
    }

    const handleEnded = () => {
      if (useDynamicVideos) {
        // Seçim yapılana kadar ilerlemiyoruz
        if (showMenu && !choiceMade) {
          return
        }
        const nextStage = currentStage + 1
        if (nextStage < videoStages) {
          triggeredStageRef.current = null
          setCurrentStage(nextStage)
          setChoiceMade(false)
          playVideoByIndex(nextStage)
        } else {
          setCurrentStage(videoStages)
          setShowSurvey(true)
        }
      } else {
        if (currentStage < videoStages && !showMenu) {
          triggeredStageRef.current = currentStage
          setShowMenu(true)
        } else if (currentStage === videoStages) {
          setShowSurvey(true)
        }
      }
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('ended', handleEnded)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('ended', handleEnded)
    }
  }, [currentStage, showMenu, isPlaying, videoStages, useDynamicVideos, playVideoByIndex, surveyConfig, dynamicVideos, choiceMade])

  // Menü gösterildiğinde videoyu güvenli pause et
  useEffect(() => {
    if (videoRef.current && showMenu) {
      safePause()
    }
  }, [showMenu, safePause])

  const toggleFullscreen = useCallback(async () => {
    try {
      const el = containerRef.current || document.documentElement
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen()
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen()
        setIsFullscreen(true)
      } else {
        if (document.exitFullscreen) await document.exitFullscreen()
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen()
        setIsFullscreen(false)
      }
    } catch {
      // ignore fullscreen errors
    }
  }, [])

  // Keyboard navigation: Space, M, F, 1/2 for choices
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Anket veya diyaloglar açıkken devre dışı bırak
      if (showSurvey || showRestartDialog || showResumeDialog) return

      // Form elemanlarına yazarken klavye kısayollarını yoksay
      const activeTag = document.activeElement?.tagName
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return

      // Seçim menüsü açıkken 1 ve 2 tuşlarıyla seçim yapabilme
      if (showMenu) {
        if (e.key === '1') {
          e.preventDefault()
          if (useDynamicVideos && dynamicVideos[currentStage]) {
            const choice1 = dynamicVideos[currentStage]?.nextVideo1 || 'next'
            makeChoice(choice1)
          } else {
            makeChoice('Kedi')
          }
          return
        }
        if (e.key === '2') {
          e.preventDefault()
          if (useDynamicVideos && dynamicVideos[currentStage]) {
            const choice2 = dynamicVideos[currentStage]?.nextVideo2
            if (choice2) makeChoice(choice2)
          } else {
            makeChoice('Köpek')
          }
          return
        }
      }

      // Video oynatılırken kontroller
      if (videoRef.current && isPlaying) {
        if (e.code === 'Space') {
          e.preventDefault()
          if (videoRef.current.paused) {
            safePlay()
          } else {
            safePause()
          }
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault()
          toggleMute()
        } else if (e.key === 'f' || e.key === 'F') {
          e.preventDefault()
          toggleFullscreen()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, showSurvey, showMenu, showRestartDialog, showResumeDialog, useDynamicVideos, dynamicVideos, currentStage, makeChoice, safePlay, safePause, toggleMute, toggleFullscreen])

  // Fullscreen change sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const handleSurveyPageComplete = async (pageData) => {
    const newSurveyData = { ...surveyData, ...pageData }
    setSurveyData(newSurveyData)

    const newStage = currentStage + 1

    if (newStage >= TOTAL_STAGES) {
      // Son aşama - anketi tamamlandı olarak işaretle
      setCurrentStage(TOTAL_STAGES)
      setShowSurvey(false)
      setShowFinal(true)
      setSurveyCompleted(true)

      if (currentUser) {
        try {
          await saveVideoProgress(currentUser.uid, {
            currentStage: videoStages,
            catCount,
            dogCount,
            finalResult,
            status: 'completed',
          })
          await refreshUserData?.(currentUser.uid)
        } catch {
          // Offline durumda yanıt zaten kuyruğa alınmıştır
        }
      }
    } else {
      setCurrentStage(newStage)
    }
  }

  const handleBackToDashboard = () => {
    if (typeof onBack === 'function') {
      onBack()
    } else {
      navigate(-1)
    }
  }

  // Eğer userData veya surveyConfig yüklenmediyse, tema uyumlu loading göster
  if (!userData || !surveyConfig) {
    return (
      <div className="min-h-[400px] flex items-center justify-center bg-canvas text-on-surface rounded-xl border border-surface-border">
        <div className="flex items-center gap-2 text-sm text-on-surface-variant">
          <span className="material-symbols-rounded animate-spin text-xl text-brand">hourglass_empty</span>
          <span>Oynatıcı hazırlanıyor...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-5xl">
      {/* Top App Bar */}
      <div className="flex justify-between items-center px-4 py-3 rounded-xl bg-surface border border-surface-border shadow-subtle transition-colors">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBackToDashboard}
            aria-label="Geri Dön"
            className="p-2 hover:bg-surface-subtle text-on-surface-variant hover:text-on-surface rounded-lg border border-surface-border transition flex items-center justify-center"
            title="Geri Dön"
          >
            <span className="material-symbols-rounded text-lg">arrow_back</span>
          </button>
          {userData?.fullName && (
            <div>
              <div className="font-semibold text-xs text-on-surface">{userData.fullName}</div>
              <div className="text-[11px] font-mono text-on-surface-variant">{userData.email}</div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Grup Bilgisi - Normal Kullanıcılar için */}
          {userData?.group !== 'Admin' && userData?.group && (
            <div className="px-3 py-1 rounded-md text-xs font-mono font-medium flex items-center gap-2 bg-surface-subtle border border-surface-border text-on-surface">
              <span className="w-2 h-2 rounded-full bg-brand animate-pulse"></span>
              <span>{userData.group} Kohortu</span>
            </div>
          )}
        </div>
      </div>

      {/* Admin Anket Bilgi Paneli */}
      {userData?.group === 'Admin' && selectedGroup && (
        <div className="p-4 rounded-xl border border-surface-border bg-surface shadow-subtle flex items-start gap-4 transition-colors">
          <div className="w-10 h-10 rounded-lg bg-surface-subtle border border-surface-border flex items-center justify-center text-brand flex-shrink-0">
            <span className="material-symbols-rounded text-xl">
              {selectedGroup === 'Kontrol' ? 'science' : 'biotech'}
            </span>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-xs uppercase font-mono tracking-wider text-on-surface">
                {selectedGroup} Kohortu Önizlemesi
              </h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-subtle text-brand font-semibold">
                Test Modu
              </span>
            </div>
            <p className="text-xs text-on-surface-variant mb-3 font-sans">
              Şu an {selectedGroup} grubu katılımcılarının karşılaşacağı video akışı ve anket soruları test edilmektedir.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="flex items-center gap-2 text-on-surface-variant">
                <span className="material-symbols-rounded text-base text-brand">smart_display</span>
                <span><strong>{dynamicVideos.length}</strong> Aşamalı Video</span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant">
                <span className="material-symbols-rounded text-base text-brand">quiz</span>
                <span><strong>{surveyConfig?.questions?.length || 0}</strong> Değerlendirme Sorusu</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video Container */}
      <div ref={containerRef} className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-surface-border shadow-md group">
        {/* Progress Badge */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 pointer-events-none">
          <div className="bg-black/75 text-white border border-white/10 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand"></span>
            <span>
              {currentStage === 0 && 'Giriş Sahnesi'}
              {currentStage > 0 && currentStage <= videoStages && `Video: ${currentStage} / ${videoStages}`}
              {currentStage > videoStages && currentStage < TOTAL_STAGES && `Anket: ${currentStage - videoStages} / ${surveyStageCount}`}
              {currentStage === TOTAL_STAGES && 'Tamamlandı'}
            </span>
          </div>
        </div>

        {/* Top Right Controls Overlay (Audio Control & Fullscreen) */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          {/* Volume Control */}
          <div className="flex items-center gap-1.5 bg-black/75 hover:bg-black/90 px-2.5 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm transition shadow-sm">
            <button
              onClick={toggleMute}
              aria-label={isMuted || volume === 0 ? 'Sesi Aç' : 'Sesi Kapat'}
              className="text-white/90 hover:text-white transition flex items-center justify-center"
              title={isMuted || volume === 0 ? 'Sesi Aç (M)' : 'Sesi Kapat (M)'}
            >
              <span className="material-symbols-rounded text-lg">
                {isMuted || volume === 0 ? 'volume_off' : volume < 0.5 ? 'volume_down' : 'volume_up'}
              </span>
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Ses düzeyi"
              className="w-16 sm:w-20 h-1.5 accent-brand bg-white/30 rounded-lg cursor-pointer transition-opacity"
              title={`Ses Düzeyi: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>

          {/* Fullscreen toggle inside player */}
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            className="p-1.5 sm:p-2 bg-black/75 hover:bg-black/90 text-white/90 hover:text-white rounded-lg border border-white/15 backdrop-blur-sm transition shadow-sm flex items-center justify-center"
            title={isFullscreen ? 'Tam Ekrandan Çık (F)' : 'Tam Ekran (F)'}
          >
            <span className="material-symbols-rounded text-lg sm:text-xl">{isFullscreen ? 'fullscreen_exit' : 'fullscreen'}</span>
          </button>
        </div>

        {/* Video Element */}
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          preload="metadata"
          onError={(e) => {
            console.warn('[VideoPlayer] Video kaynağı yüklenemedi, fallback devreye alınıyor:', e)
            const video = videoRef.current
            if (!video) return
            if (fallbackAttemptedRef.current) {
              setMediaError(true)
              return
            }
            fallbackAttemptedRef.current = true
            const fallback = normalizeVideoUrl('', currentStage)
            if (!video.src.endsWith(fallback)) {
              video.src = fallback
              video.load()
              safePlay()
            } else {
              setMediaError(true)
            }
          }}
        />

        {/* Media Error Recovery Overlay */}
        {mediaError && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 z-40 text-center text-white">
            <span className="material-symbols-rounded text-4xl text-amber-400 mb-2">error_outline</span>
            <h3 className="text-lg font-bold mb-1">Video Yüklenemedi</h3>
            <p className="text-xs text-gray-300 max-w-sm mb-4">
              Medya kaynağına erişilemiyor. İnternet bağlantınızı kontrol edip tekrar deneyebilirsiniz.
            </p>
            <button
              onClick={() => {
                fallbackAttemptedRef.current = false
                setMediaError(false)
                if (useDynamicVideos && dynamicVideos.length > 0) {
                  playVideoByIndex(currentStage)
                } else {
                  playVideo(currentStage === 0 ? 'intro' : 'cat')
                }
              }}
              className="px-4 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover text-xs font-semibold transition"
            >
              Tekrar Dene
            </button>
          </div>
        )}

        {/* Pre-buffering hidden elements for seamless zero-lag branching */}
        <div className="hidden" aria-hidden="true">
          {upcomingPreloadUrls.map((url, i) => (
            <video
              key={`preload-${url}-${i}`}
              src={url}
              preload="auto"
              muted
              playsInline
            />
          ))}
        </div>

        {/* Progress Bar */}
        {isPlaying && videoDuration > 0 && (
          <div className="absolute bottom-0 left-0 w-full h-1 bg-black/50 z-10">
            <div
              ref={progressBarRef}
              className="h-full bg-brand transition-all duration-150"
              style={{ width: '0%' }}
            />
          </div>
        )}

        {/* Start Button Overlay */}
        {!isPlaying && !showRestartDialog && !showResumeDialog && (
          <div 
            className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center cursor-pointer z-30 transition"
            onClick={handleStart}
          >
            <div className="w-16 h-16 bg-brand text-white rounded-full flex items-center justify-center hover:scale-105 shadow-md transition-transform">
              <span className="material-symbols-rounded text-4xl translate-x-0.5">play_arrow</span>
            </div>
            <span className="mt-3 text-xs text-white/90 bg-black/70 px-3 py-1 rounded-md border border-white/10">
              Başlatmak için tıklayın veya [Space]
            </span>
          </div>
        )}

        {/* Decision Menu Overlay */}
        {showMenu && !showFinal && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 z-30 text-white animate-fade-in">
            <div className="max-w-xl text-center mb-6">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand bg-brand-light px-2.5 py-1 rounded-md mb-2">
                Karar Noktası
              </span>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-1 text-white">
                {dynamicVideos[currentStage]?.generalQuestion || 'Tercihinizi belirleyin'}
              </h3>
              <p className="text-xs sm:text-sm text-gray-300">
                {dynamicVideos[currentStage]?.question1 && dynamicVideos[currentStage]?.question2
                  ? 'Seçiminizi yaparak videoyu yönlendirin:'
                  : 'Devam etmek için seçiminizi yapın:'
                }
              </p>
            </div>

            <div className="flex gap-4 flex-wrap justify-center w-full max-w-md">
              {useDynamicVideos && currentStage < dynamicVideos.length && dynamicVideos[currentStage]?.question1 ? (
                // Dinamik seçenek butonları
                <>
                  {(() => {
                    const q1 = dynamicVideos[currentStage]?.question1 || ''
                    const q2 = dynamicVideos[currentStage]?.question2 || ''

                    const getIcon = (text) => {
                      const lower = text.toLowerCase()
                      if (lower.includes('kedi') || lower.includes('cat')) return 'pets'
                      if (lower.includes('köpek') || lower.includes('kopek') || lower.includes('dog')) return 'sound_detection_dog_barking'
                      return 'check_circle'
                    }

                    return (
                      <>
                        <button
                          onClick={() => makeChoice(dynamicVideos[currentStage]?.nextVideo1 || 'next')}
                          className="relative flex-1 min-w-[140px] p-4 rounded-xl bg-surface border border-white/20 hover:border-brand transition flex flex-col items-center gap-2 text-white group"
                        >
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/50 border border-white/20 text-[10px] text-white/80">
                            1
                          </span>
                          <span className="material-symbols-rounded text-2xl text-brand">
                            {getIcon(q1)}
                          </span>
                          <span className="text-sm font-semibold text-center">{q1}</span>
                        </button>
                        {q2 && (
                          <button
                            onClick={() => makeChoice(dynamicVideos[currentStage]?.nextVideo2 || 'next')}
                            className="relative flex-1 min-w-[140px] p-4 rounded-xl bg-surface border border-white/20 hover:border-brand transition flex flex-col items-center gap-2 text-white group"
                          >
                            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/50 border border-white/20 text-[10px] text-white/80">
                              2
                            </span>
                            <span className="material-symbols-rounded text-2xl text-brand">
                              {getIcon(q2)}
                            </span>
                            <span className="text-sm font-semibold text-center">{q2}</span>
                          </button>
                        )}
                      </>
                    )
                  })()}
                </>
              ) : (
                // Standart Seçenek Butonları
                <>
                  <button
                    onClick={() => makeChoice('Kedi')}
                    className="relative flex-1 min-w-[140px] p-5 rounded-xl bg-surface border border-white/20 hover:border-brand transition flex flex-col items-center gap-2 text-white group"
                  >
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/50 border border-white/20 text-[10px] text-white/80">
                      1
                    </span>
                    <span className="material-symbols-rounded text-3xl text-brand">pets</span>
                    <span className="text-sm font-semibold">Kedi</span>
                  </button>
                  <button
                    onClick={() => makeChoice('Köpek')}
                    className="relative flex-1 min-w-[140px] p-5 rounded-xl bg-surface border border-white/20 hover:border-brand transition flex flex-col items-center gap-2 text-white group"
                  >
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/50 border border-white/20 text-[10px] text-white/80">
                      2
                    </span>
                    <span className="material-symbols-rounded text-3xl text-brand">sound_detection_dog_barking</span>
                    <span className="text-sm font-semibold">Köpek</span>
                  </button>
                </>
              )}
            </div>

            {currentStage === videoStages && !showFinal && (
              <button
                onClick={() => {
                  setShowFinal(true)
                  setShowMenu(false)
                }}
                className="mt-5 px-6 py-2.5 bg-brand text-white hover:bg-brand-hover rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 shadow-sm transition"
              >
                <span className="material-symbols-rounded text-base">assignment</span>
                <span>Ankete Geç</span>
              </button>
            )}
          </div>
        )}

        {/* Final Result Overlay */}
        {showFinal && finalResult && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 z-30 text-white animate-fade-in text-center">
            <div className="w-12 h-12 rounded-xl bg-brand text-white flex items-center justify-center mb-3">
              <span className="material-symbols-rounded text-2xl">verified</span>
            </div>
            <h3 className="text-2xl font-bold mb-2">
              {surveyCompleted ? 'Deney Tamamlandı' : 'Video Aşaması Tamamlandı'}
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 max-w-sm mb-5">
              {surveyCompleted 
                ? 'Katılımınız için teşekkür ederiz. Yanıtlarınız kaydedildi.' 
                : 'Seçimleriniz kaydedildi. Şimdi değerlendirme anketini doldurabilirsiniz.'
              }
            </p>
            {!surveyCompleted ? (
              <button
                onClick={() => {
                  setShowFinal(false)
                  setShowSurvey(true)
                  setCurrentStage(videoStages)
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-brand text-white hover:bg-brand-hover rounded-lg text-xs font-semibold uppercase tracking-wider shadow-sm transition"
              >
                <span className="material-symbols-rounded text-base">assignment</span>
                <span>Değerlendirme Anketine Başla</span>
              </button>
            ) : (
              <button
                onClick={() => navigate('/tesekkur')}
                className="flex items-center gap-2 px-5 py-2.5 bg-brand text-white hover:bg-brand-hover rounded-lg text-xs font-semibold uppercase tracking-wider shadow-sm transition"
              >
                <span className="material-symbols-rounded text-base">done_all</span>
                <span>Deneyi Sonlandır</span>
              </button>
            )}
          </div>
        )}

        {/* Restart Dialog */}
        {showRestartDialog && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="restart-dialog-title"
            className="absolute inset-0 bg-black/75 flex items-center justify-center p-4 z-40 animate-fade-in"
          >
            <div className="bg-surface border border-surface-border p-6 rounded-xl max-w-sm w-full shadow-lg text-on-surface">
              <h3 id="restart-dialog-title" className="text-lg font-bold mb-2">Oturumu Baştan Başlat?</h3>
              <p className="text-xs text-on-surface-variant mb-5 leading-relaxed">
                Bu deneyi daha önce tamamladınız. Yeniden başlamak mevcut seçimlerinizi sıfırlayacaktır.
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowRestartDialog(false)}
                  className="px-3.5 py-1.5 text-xs font-medium rounded-lg text-on-surface-variant hover:bg-surface-subtle transition"
                >
                  İptal
                </button>
                <button
                  onClick={confirmRestart}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
                >
                  Yeniden Başla
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Resume Dialog */}
        {showResumeDialog && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-dialog-title"
            className="absolute inset-0 bg-black/75 flex items-center justify-center p-4 z-40 animate-fade-in"
          >
            <div className="bg-surface border border-surface-border p-6 rounded-xl max-w-sm w-full shadow-lg text-on-surface">
              <h3 id="resume-dialog-title" className="text-lg font-bold mb-2">Kaldığınız Yerden Devam</h3>
              <p className="text-xs text-on-surface-variant mb-5 leading-relaxed">
                Önceki oturumunuzda <strong>{userData?.videoProgress?.currentStage || 0} / {videoStages}</strong> aşamadasınız. Devam etmek mi yoksa baştan başlamak mı istersiniz?
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={handleRestartFromProgress}
                  className="px-3.5 py-1.5 text-xs font-medium rounded-lg text-on-surface-variant hover:bg-surface-subtle transition"
                >
                  Baştan Başla
                </button>
                <button
                  onClick={handleResumeFromProgress}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-brand text-white hover:bg-brand-hover transition shadow-sm"
                >
                  Devam Et
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Survey Overlay */}
        {showSurvey && currentStage >= videoStages && (
          <div className="absolute inset-0 bg-canvas overflow-y-auto z-50 p-4 sm:p-6 animate-fade-in">
            <div className="max-w-2xl mx-auto py-4">
              <Suspense
                fallback={
                  <div className="p-8 text-center bg-surface border border-surface-border rounded-xl text-xs text-on-surface-variant">
                    Anket formu yükleniyor...
                  </div>
                }
              >
                <SurveyForm
                  currentStage={currentStage}
                  videoStages={videoStages}
                  surveyData={surveyData}
                  onPageComplete={handleSurveyPageComplete}
                  finalResult={finalResult}
                  currentUser={currentUser}
                  userData={userData}
                  initialConfig={surveyConfig}
                  onSurveyStageCountChange={setSurveyStageCount}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>

      {/* Footer Keyboard Hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-on-surface-variant pt-1">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-surface-border text-[11px] font-mono">Space</kbd>
            Oynat / Duraklat
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-surface-border text-[11px] font-mono">M</kbd>
            Sessiz
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-surface-border text-[11px] font-mono">F</kbd>
            Tam Ekran
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-surface-border text-[11px] font-mono">1</kbd>
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-surface-border text-[11px] font-mono">2</kbd>
            Seçenekler
          </span>
        </div>
        <span className="text-[11px]">İnteraktif Video Araştırma Çalışması</span>
      </div>
    </div>
  )
}

export default VideoPlayer
