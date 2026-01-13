import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getSurveyConfig, recordChoice, resetUserProgress, saveVideoProgress } from '../services/database.service.js'
import SurveyForm from './SurveyForm'

const VideoPlayer = ({ toggleTheme, isDark, selectedGroup }) => {
  const { currentUser, userData } = useAuth()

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

  // Video progress
  const [videoCurrentTime, setVideoCurrentTime] = useState(0)
  const [videoDuration, setVideoDuration] = useState(0)

  // Survey data
  const [surveyData, setSurveyData] = useState({})
  const [surveyStageCount, setSurveyStageCount] = useState(3)

  // Dynamic survey/video config
  const [videoStages, setVideoStages] = useState(5)
  const [dynamicVideos, setDynamicVideos] = useState([])
  const [useDynamicVideos, setUseDynamicVideos] = useState(false)
  const [choiceMade, setChoiceMade] = useState(false)
  const [surveyConfig, setSurveyConfig] = useState(null)
  const [activeGroup, setActiveGroup] = useState(null)

  const videoRef = useRef(null)
  const containerRef = useRef(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const TOTAL_STAGES = videoStages + surveyStageCount + 1

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const userGroup = userData?.group
        const userType = userData?.type

        // Admin için selectedGroup kullan, normal kullanıcılar için userGroup
        const effectiveGroup = userType === 'Admin' && selectedGroup ? selectedGroup : userGroup
        setActiveGroup(effectiveGroup)

        // Grup'a göre doğru config'i yükle (videolar)
        const cfg = await getSurveyConfig(effectiveGroup)

        // Sorular her zaman Tümü'nden alınır
        const questionsCfg = await getSurveyConfig('Tümü')

        // Config'i birleştir - videolar seçilen gruptan, sorular Tümü'nden
        const mergedConfig = {
          ...cfg,
          questions: questionsCfg?.questions || []
        }

        setSurveyConfig(mergedConfig)

        if (mergedConfig?.published && Array.isArray(mergedConfig.videos) && mergedConfig.videos.length) {
          // Yeni yapıda her grup kendi videolarını içeriyor, filtreleme gerekmiyor
          const filteredVideos = mergedConfig.videos

          setDynamicVideos(filteredVideos)
          setVideoStages(filteredVideos.length)
          setUseDynamicVideos(true)
        } else {
          setVideoStages(5)
          setUseDynamicVideos(false)
        }
      } catch (error) {
        // Video config load error
        setVideoStages(5)
        setUseDynamicVideos(false)
      }
    }
    loadConfig()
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
    }
    setCurrentStage(0)
    setCatCount(0)
    setDogCount(0)
    setShowMenu(false)
    setShowFinal(false)
    setShowSurvey(false)
    setSurveyCompleted(false)
    setIsPlaying(true)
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
      setCurrentStage(savedStage)
      setCatCount(savedCat)
      setDogCount(savedDog)
      if (savedResult) setFinalResult(savedResult)
      setShowResumeDialog(false)
      setIsPlaying(true)
      setChoiceMade(false)

      // Video sahnesini doğrudan oynat
      if (useDynamicVideos && dynamicVideos.length > savedStage && dynamicVideos[savedStage]) {
        videoRef.current.src = dynamicVideos[savedStage].url
        videoRef.current.play()
        setShowMenu(true) // Seçim menüsünü göster
      }
    }
  }

  const handleRestartFromProgress = async () => {
    // Baştan başla
    if (currentUser) {
      await resetUserProgress(currentUser.uid)
    }
    setCurrentStage(0)
    setCatCount(0)
    setDogCount(0)
    setShowMenu(false)
    setShowFinal(false)
    setShowSurvey(false)
    setSurveyCompleted(false)
    setIsPlaying(true)
    setFinalResult(null)
    setShowResumeDialog(false)
    setSurveyData({})
    if (useDynamicVideos && dynamicVideos.length > 0) {
      playVideoByIndex(0)
    } else {
      playVideo('intro')
    }
  }

  const playVideo = useCallback((type) => {
    if (!videoRef.current) return

    if (useDynamicVideos && dynamicVideos.length) {
      // type is url when dynamic
      videoRef.current.src = type || dynamicVideos[0]?.url || ''
    } else {
      const videoMap = {
        intro: '/videos/video-sky.mp4',
        cat: '/videos/video-cat.mp4',
        dog: '/videos/video-dog.mp4',
        cat2: '/videos/video-cat-2.mp4',
        dog2: '/videos/video-dog-2.mp4',
      }
      videoRef.current.src = videoMap[type] || videoMap.intro
    }
    videoRef.current.play()
  }, [dynamicVideos, useDynamicVideos])

  const playVideoByIndex = useCallback((idx) => {
    if (!videoRef.current || !dynamicVideos[idx]) return
    videoRef.current.src = dynamicVideos[idx].url
    videoRef.current.play()
  }, [dynamicVideos])

  const makeChoice = useCallback(async (choice) => {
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
    setShowFinal(newStage === videoStages)
    setShowSurvey(false)
    setFinalResult(newFinalResult)

    if (newStage < videoStages) {
      if (useDynamicVideos) {
        // Seçime göre ilgili videoya git
        // choice parameter dynamicVideos[currentStage].nextVideo1 veya nextVideo2 (video label)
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

      // Update progress bar
      setVideoCurrentTime(video.currentTime)
      setVideoDuration(video.duration)

      // Anket tetikleme modunu kontrol et
      let shouldShowMenu = false
      const triggerMode = dynamicVideos[currentStage]?.triggerMode || surveyConfig?.triggerMode

      if (triggerMode === 'progress') {
        // Video ilerleme yüzdesine göre tetikle (%75 ve %85)
        const progressPercent = (video.currentTime / video.duration) * 100
        if ((progressPercent > 75 && progressPercent < 76) || (progressPercent > 85 && progressPercent < 86)) {
          shouldShowMenu = true
        }
      } else if (triggerMode === 'none') {
        // Video %99 izlenildiğinde tetikle
        const progressPercent = (video.currentTime / video.duration) * 100
        if (progressPercent > 99) {
          shouldShowMenu = true
        }
      } else {
        // Test modu - 5 saniye sonra tetikle (varsayılan)
        const triggerTime = surveyConfig?.triggerTime || 5
        if (video.currentTime > triggerTime) {
          shouldShowMenu = true
        }
      }

      if (shouldShowMenu && !showMenu && currentStage < videoStages && isPlaying) {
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
          // Menü gösteriliyorsa ve seçim yapılmadıysa, ilerlemiyoruz
          return
        }
        const nextStage = currentStage + 1
        if (nextStage < videoStages) {
          setCurrentStage(nextStage)
          setChoiceMade(false)
          playVideoByIndex(nextStage)
        } else {
          setCurrentStage(videoStages)
          setShowSurvey(true)
        }
      } else {
        if (currentStage < videoStages && !showMenu) {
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
  }, [currentStage, showMenu, isPlaying, videoStages, useDynamicVideos, playVideoByIndex, surveyConfig, dynamicVideos])

  // Menü gösterildiğinde videoyu pause et
  useEffect(() => {
    if (videoRef.current) {
      if (showMenu) {
        videoRef.current.pause()
      }
    }
  }, [showMenu])

  // Space tuşu ile pause/play, M tuşu ile mute (sadece video gösteriliyorken)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Anket gösteriliyorsa tuş kombinasyonlarını devre dışı bırak
      if (showSurvey) return

      if (videoRef.current && isPlaying) {
        if (e.code === 'Space') {
          e.preventDefault()
          if (videoRef.current.paused) {
            videoRef.current.play()
          } else {
            videoRef.current.pause()
          }
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault()
          videoRef.current.muted = !videoRef.current.muted
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, showSurvey])

  // Fullscreen change sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const toggleFullscreen = async () => {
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
    } catch (err) {
      // ignore fullscreen errors
    }
  }

  const handleSurveyPageComplete = (pageData) => {
    const newSurveyData = { ...surveyData, ...pageData }
    setSurveyData(newSurveyData)

    const newStage = currentStage + 1

    if (newStage === TOTAL_STAGES) {
      // Son aşama - anketi kaydet
      setCurrentStage(newStage)
      setShowSurvey(false)
      setShowFinal(true)
      setSurveyCompleted(true)

      // Anketi tamamladığını kaydet
      if (currentUser) {
        saveVideoProgress(currentUser.uid, {
          currentStage,
          catCount,
          dogCount,
          finalResult,
          status: 'completed',
        }).catch(err => { /* Error saving completed survey */ })
      }
    } else {
      // Bir sonraki anket sayfasına geç
      setCurrentStage(newStage)
    }
  }

  const navigate = useNavigate()

  const handleBackToDashboard = () => {
    navigate(-1)
  }

  // Eğer userData veya surveyConfig yüklenmediyse, loading göster
  if (!userData || !surveyConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-white text-xl">Yükleniyor...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-5xl">
      {/* Top App Bar */}
      <div className={`flex justify-between items-center px-4 py-3 rounded-lg ${isDark ? 'bg-black/30' : 'bg-gray-100/50'}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={handleBackToDashboard}
            className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition"
            title="Geri Dön"
          >
            <span className="material-symbols-rounded text-xl">arrow_back</span>
          </button>
          {userData?.fullName && (
            <div>
              <div className="font-medium text-sm">{userData.fullName}</div>
              <div className="text-xs opacity-75">{userData.email}</div>
            </div>
          )}

        </div>

        <div className="flex items-center gap-3">
          {/* Grup Bilgisi - Normal Kullanıcılar için */}
          {userData?.group !== 'Admin' && userData?.group && (
            <div className={`px-3 py-1.5 rounded-full text-sm flex items-center gap-2 backdrop-blur-sm font-medium ${userData.group === 'Kontrol' ? 'bg-blue-600/80 text-white' :
              userData.group === 'Deney' ? 'bg-green-600/80 text-white' : 'bg-gray-500/80 text-white'
              }`}>
              <span className="material-symbols-rounded text-base">
                {userData.group === 'Kontrol' ? 'science' : 'biotech'}
              </span>
              <span>{userData.group} Grubu</span>
            </div>
          )}

          {/* fullscreen button is shown inside the player container */}
        </div>

      </div>

      {/* Admin Anket Bilgi Paneli */}
      {userData?.group === 'Admin' && selectedGroup && (
        <div className={`p-4 rounded-lg border-2 flex items-start gap-4 backdrop-blur-sm ${selectedGroup === 'Kontrol' ? 'bg-blue-600/20 border-blue-400/60 text-blue-900 dark:text-blue-100' :
          selectedGroup === 'Deney' ? 'bg-green-600/20 border-green-400/60 text-green-900 dark:text-green-100' :
            'bg-gray-600/20 border-gray-400/60 text-gray-900 dark:text-gray-100'
          }`}>
          <span className="material-symbols-rounded text-2xl flex-shrink-0 mt-1">
            {selectedGroup === 'Kontrol' ? 'science' : 'biotech'}
          </span>
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-1">
              {selectedGroup === 'Kontrol' ? '🔬 Kontrol Grubu' : selectedGroup === 'Deney' ? '🧬 Deney Grubu' : selectedGroup}
            </h3>
            <p className="text-sm opacity-90 mb-2">
              {selectedGroup} grubu için anketleri test ediyorsunuz
            </p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-1">
                <span className="material-symbols-rounded text-base">videocam</span>
                <span><strong>{dynamicVideos.length}</strong> Video</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="material-symbols-rounded text-base">help</span>
                <span><strong>{surveyConfig?.questions?.length || 0}</strong> Ortak Soru</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div ref={containerRef} className="relative w-full max-w-5xl aspect-video bg-black rounded-md3-large overflow-hidden shadow-2xl">
        {/* Progress Badge */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
          <div className="bg-black/60 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-sm flex items-center gap-2">
            <span className="material-symbols-rounded text-base">timelapse</span>
            <span>
              {currentStage === 0 && 'Giriş'}
              {currentStage > 0 && currentStage <= videoStages && `Video Aşama: ${currentStage} / ${videoStages}`}
              {currentStage > videoStages && currentStage < TOTAL_STAGES && `Anket Aşama: ${currentStage - videoStages} / ${surveyStageCount}`}
              {currentStage === TOTAL_STAGES && 'Tamamlandı'}
            </span>
          </div>
        </div>

        {/* Fullscreen toggle inside player */}
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={toggleFullscreen}
            className="p-2 bg-black/40 hover:bg-black/30 text-white rounded-full transition"
            title="Tam ekran">
            <span className="material-symbols-rounded text-xl">{isFullscreen ? 'fullscreen_exit' : 'fullscreen'}</span>
          </button>
        </div>

        {/* Video Element */}
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          preload="metadata"
        />

        {/* Progress Bar */}
        {isPlaying && videoDuration > 0 && (
          <div className="absolute bottom-0 left-0 w-full h-1 bg-black/40 z-10">
            <div
              className="h-full bg-primary-light transition-all duration-100"
              style={{ width: `${(videoCurrentTime / videoDuration) * 100}%` }}
            />
          </div>
        )}

        {/* Start Button */}
        {!isPlaying && !showRestartDialog && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer" onClick={handleStart}>
            <div className="w-20 h-20 bg-primary-light rounded-full flex items-center justify-center hover:scale-110 transition-transform">
              <span className="material-symbols-rounded text-5xl text-primary-dark">play_arrow</span>
            </div>
          </div>
        )}

        {/* Menu Overlay */}
        {showMenu && !showFinal && (
          <div className="absolute inset-0 bg-black/5 backdrop-blur-sm flex flex-col items-center justify-end z-30 text-white">
            <h3 className="text-xl font-medium mb-2 px-4 text-center">
              {dynamicVideos[currentStage]?.generalQuestion || `[Boş - Video: ${dynamicVideos[currentStage]?.label}]`}
            </h3>
            <h4 className="text-lg text-gray-300 mb-8">
              {dynamicVideos[currentStage]?.question1 && dynamicVideos[currentStage]?.question2
                ? `"${dynamicVideos[currentStage].question1}" veya "${dynamicVideos[currentStage].question2}"`
                : dynamicVideos[currentStage]?.question1
                  ? `"${dynamicVideos[currentStage].question1}"`
                  : 'Lütfen bir seçenek belirleyin:'
              }
            </h4>

            <div className="flex gap-6 flex-wrap justify-center">
              {useDynamicVideos && currentStage < dynamicVideos.length && dynamicVideos[currentStage]?.question1 ? (
                // Dinamik butonlar - sonraki video sorusu seçenekleri
                <>
                  {(() => {
                    const q1 = dynamicVideos[currentStage]?.question1 || ''
                    const q2 = dynamicVideos[currentStage]?.question2 || ''

                    // Sorunun içeriğine göre ikon seç
                    const getIcon = (text) => {
                      const lower = text.toLowerCase()
                      if (lower.includes('kedi')) return 'pets'
                      if (lower.includes('köpek') || lower.includes('kopek') || lower.includes('dog')) return 'sound_detection_dog_barking'
                      return 'check_circle'
                    }

                    return (
                      <>
                        <button
                          onClick={() => makeChoice(dynamicVideos[currentStage]?.nextVideo1 || 'next')}
                          className="bg-primary-container text-on-primary-container dark:bg-primary-dark/40 dark:text-primary-light hover:bg-opacity-80 px-6 py-3 rounded-md3-large flex flex-col items-center gap-2 transition-transform hover:scale-105"
                        >
                          <span className="material-symbols-rounded text-3xl">{getIcon(q1)}</span>
                          <span className="text-base font-medium">{q1}</span>
                        </button>
                        {q2 && (
                          <button
                            onClick={() => makeChoice(dynamicVideos[currentStage]?.nextVideo2 || 'next')}
                            className="bg-primary-container text-on-primary-container dark:bg-primary-dark/40 dark:text-primary-light hover:bg-opacity-80 px-6 py-3 rounded-md3-large flex flex-col items-center gap-2 transition-transform hover:scale-105"
                          >
                            <span className="material-symbols-rounded text-3xl">{getIcon(q2)}</span>
                            <span className="text-base font-medium">{q2}</span>
                          </button>
                        )}
                      </>
                    )
                  })()}
                </>
              ) : (
                // Statik butonlar (intro ve eski format)
                <>
                  <button
                    onClick={() => makeChoice('Kedi')}
                    className="bg-primary-container text-on-primary-container dark:bg-primary-dark/40 dark:text-primary-light hover:bg-opacity-80 px-8 py-6 rounded-md3-large flex flex-col items-center gap-3 transition-transform hover:scale-105"
                  >
                    <span className="material-symbols-rounded text-5xl">pets</span>
                    <span className="text-lg font-medium">Kedi</span>
                  </button>
                  <button
                    onClick={() => makeChoice('Köpek')}
                    className="bg-primary-container text-on-primary-container dark:bg-primary-dark/40 dark:text-primary-light hover:bg-opacity-80 px-8 py-6 rounded-md3-large flex flex-col items-center gap-3 transition-transform hover:scale-105"
                  >
                    <span className="material-symbols-rounded text-5xl">sound_detection_dog_barking</span>
                    <span className="text-lg font-medium">Köpek</span>
                  </button>
                </>
              )}
              {currentStage === videoStages && !showFinal && (
                <button
                  onClick={() => {
                    setShowFinal(true)
                    setShowMenu(false)
                  }}
                  className="bg-primary hover:bg-opacity-80 px-8 py-6 rounded-md3-large flex flex-col items-center gap-3 transition-transform hover:scale-105"
                >
                  <span className="material-symbols-rounded text-5xl">assignment</span>
                  <span className="text-lg font-medium">Ankete Geç</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Final Result */}
        {showFinal && finalResult && (
          <div className="absolute inset-0 bg-black/5 backdrop-blur-sm flex flex-col items-center justify-center z-30 text-white">
            <h3 className="text-3xl font-medium mb-2">
              {surveyCompleted ? 'Teşekkürler!' : 'Deney Tamamlandı!'}
            </h3>
            <h4 className="text-xl text-gray-300 mb-4">
              {surveyCompleted ? 'Anket başarıyla kaydedildi.' : 'Sonuçlarınız analiz edildi.'}
            </h4>
            {/* <div className="text-4xl font-bold text-primary-light mb-8">{finalResult}</div> */}
            {!surveyCompleted && (
              <button
                onClick={() => {
                  setShowFinal(false)
                  setShowSurvey(true)
                  setCurrentStage(videoStages)
                }}
                className="flex items-center gap-2 px-6 py-3 bg-primary-light text-primary-dark rounded-full hover:bg-opacity-90 transition"
              >
                <span className="material-symbols-rounded">assignment</span>
                <span>Anketi Doldur</span>
              </button>
            )}
          </div>
        )}

        {/* Restart Dialog */}
        {showRestartDialog && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-40">
            <div className="bg-surface-container p-8 rounded-md3-xl max-w-md mx-4 text-white">
              <div className="text-center mb-4">
                <span className="material-symbols-rounded text-4xl text-primary-light">history</span>
              </div>
              <h3 className="text-2xl font-medium mb-3 text-center">Tekrar Başlat?</h3>
              <p className="text-gray-300 mb-6 text-center">
                Bu deneyi daha önce tamamladınız. Yeniden başlamak mevcut sonuçlarınızı sıfırlayacaktır.
                <br /><br />
                Devam etmek istiyor musunuz?
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setShowRestartDialog(false)}
                  className="px-4 py-2 hover:bg-white/10 rounded-full transition"
                >
                  İptal
                </button>
                <button
                  onClick={() => {
                    // Kullanıcı yeniden başladığında anketi direkt aç
                    const existingResult = userData?.videoProgress?.finalResult || userData?.choice || finalResult
                    setShowRestartDialog(false)
                    setShowMenu(false)
                    setShowFinal(false)
                    setFinalResult(existingResult)
                    setCurrentStage(videoStages + 1)
                    setShowSurvey(true)
                  }}
                  className="px-4 py-2 bg-primary text-white rounded-full hover:bg-opacity-90 transition"
                >
                  Ankete Geç
                </button>
                <button
                  onClick={confirmRestart}
                  className="px-4 py-2 bg-primary-light text-primary-dark rounded-full hover:bg-opacity-90 transition"
                >
                  Yeniden Başla
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Resume Dialog */}
        {showResumeDialog && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-40">
            <div className="bg-surface-container p-8 rounded-md3-xl max-w-md mx-4 text-white">
              <div className="text-center mb-4">
                <span className="material-symbols-rounded text-4xl text-primary-light">play_circle</span>
              </div>
              <h3 className="text-2xl font-medium mb-3 text-center">Video Eksik</h3>
              <p className="text-gray-300 mb-6 text-center">
                Önceki oturumda {userData?.videoProgress?.currentStage || 0} / {videoStages} aşamayı tamamladınız.
                <br /><br />
                Kaldığınız yerden devam etmek mi yoksa baştan başlamak mı istiyorsunuz?
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={handleRestartFromProgress}
                  className="px-4 py-2 hover:bg-white/10 rounded-full transition"
                >
                  Baştan Başla
                </button>
                <button
                  onClick={handleResumeFromProgress}
                  className="px-4 py-2 bg-primary-light text-primary-dark rounded-full hover:bg-opacity-90 transition"
                >
                  Devam Et
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Survey Overlay */}
        {showSurvey && currentStage >= videoStages && (
          <div className="absolute inset-0 bg-white overflow-y-auto z-50">
            <div className="min-h-full flex items-center justify-center p-4">
              <SurveyForm
                currentStage={currentStage}
                videoStages={videoStages}
                surveyData={surveyData}
                onPageComplete={handleSurveyPageComplete}
                finalResult={finalResult}
                currentUser={currentUser}
                userData={userData}
                onSurveyStageCountChange={setSurveyStageCount}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default VideoPlayer
