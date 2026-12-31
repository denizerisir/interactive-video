import { useCallback, useEffect, useRef, useState } from 'react'
import { getWelcomeMessage, saveWelcomeMessage } from '../services/database.service.js'
import { sanitizeHtml } from '../utils/sanitizeHtml.js'

const WelcomeMessagePanel = () => {
  const [welcomeMessage, setWelcomeMessage] = useState({
    title: 'İnteraktif Video',
    subtitle: 'Hoş Geldiniz',
    description: ''
  })
  const [loading, setLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const editorRef = useRef(null)
  const noticeTimerRef = useRef(null)

  const showNotice = useCallback((type, message) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current)
    setNotice({ type, message })
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4000)
  }, [])

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current)
    }
  }, [])

  const loadWelcomeMessage = useCallback(async () => {
    setLoading(true)
    try {
      const message = await getWelcomeMessage()
      if (message) {
        const sanitized = {
          ...message,
          description: sanitizeHtml(message.description || ''),
        }
        setWelcomeMessage(sanitized)
        if (editorRef.current) {
          editorRef.current.innerHTML = sanitized.description
        }
      }
    } catch (error) {
      console.error('Error loading welcome message:', error)
      showNotice('error', 'Hoş geldiniz mesajı yüklenemedi.')
    } finally {
      setLoading(false)
    }
  }, [showNotice])

  useEffect(() => {
    loadWelcomeMessage()
  }, [loadWelcomeMessage])

  // İlk yükleme tamamlandığında editorRef DOM içeriğini bir kez senkronize et (imleç zıplamasını önler)
  useEffect(() => {
    if (!loading && editorRef.current && editorRef.current.innerHTML !== (welcomeMessage.description || '')) {
      if (document.activeElement !== editorRef.current) {
        editorRef.current.innerHTML = sanitizeHtml(welcomeMessage.description || '')
      }
    }
  }, [loading, welcomeMessage.description])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const sanitizedPayload = {
        ...welcomeMessage,
        description: sanitizeHtml(editorRef.current?.innerHTML ?? welcomeMessage.description),
      }
      await saveWelcomeMessage(sanitizedPayload)
      setWelcomeMessage(sanitizedPayload)
      showNotice('success', 'Giriş açıklaması kaydedildi.')
    } catch (error) {
      showNotice('error', `Hata: ${error.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-on-surface-variant">Veriler yükleniyor...</div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-4 overflow-y-auto">
      <h2 className="text-2xl font-bold mb-6">Hoş Geldiniz Mesajı</h2>

      {notice && (
        <div
          className={`p-3 rounded-lg border text-xs font-medium flex items-center justify-between animate-fade-in ${
            notice.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
          }`}
        >
          <span>{notice.message}</span>
          <button onClick={() => setNotice(null)} aria-label="Kapat" className="ml-2 opacity-75 hover:opacity-100">
            <span className="material-symbols-rounded text-base">close</span>
          </button>
        </div>
      )}

      <div className="border border-outline rounded-lg p-6 bg-surface-container-high/40 space-y-4">
        {/* Başlık */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-on-surface">Başlık</label>
          <input
            type="text"
            value={welcomeMessage.title}
            onChange={(e) =>
              setWelcomeMessage({ ...welcomeMessage, title: e.target.value })
            }
            placeholder="Örn: İnteraktif Video"
            className="w-full px-4 py-2 rounded border border-outline bg-surface-container text-on-surface placeholder-on-surface-variant focus:outline-none focus:border-primary"
          />
        </div>

        {/* Alt Başlık */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-on-surface">Alt Başlık</label>
          <input
            type="text"
            value={welcomeMessage.subtitle}
            onChange={(e) =>
              setWelcomeMessage({ ...welcomeMessage, subtitle: e.target.value })
            }
            placeholder="Örn: Hoş Geldiniz"
            className="w-full px-4 py-2 rounded border border-outline bg-surface-container text-on-surface placeholder-on-surface-variant focus:outline-none focus:border-primary"
          />
        </div>

        {/* Açıklama */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-on-surface">Açıklama Metni</label>

          {/* Biçimlendirme Araçları */}
          <div className="flex gap-1 p-2 bg-surface-container border border-outline rounded-t flex-wrap">
            <button
              onClick={() => document.execCommand('bold')}
              title="Kalın (Ctrl+B)"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm font-bold transition"
            >
              B
            </button>
            <button
              onClick={() => {
                const selection = window.getSelection()
                if (selection && selection.toString()) {
                  document.execCommand('removeFormat')
                } else {
                  showNotice('error', 'Lütfen normal yapmak istediğiniz metni seçin.')
                }
              }}
              title="Normal Metin"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm transition"
            >
              N
            </button>
            <button
              onClick={() => document.execCommand('italic')}
              title="İtalik (Ctrl+I)"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm italic transition"
            >
              I
            </button>
            <button
              onClick={() => document.execCommand('underline')}
              title="Altı Çizili (Ctrl+U)"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm underline transition"
            >
              U
            </button>
            <div className="border-l border-outline/40 mx-1"></div>
            <button
              onClick={() => document.execCommand('insertUnorderedList')}
              title="Madde İşareti Listesi"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm transition"
            >
              • Liste
            </button>
            <button
              onClick={() => {
                const url = prompt('URL girin:')
                if (url && /^https?:\/\//i.test(url.trim())) {
                  document.execCommand('createLink', false, url.trim())
                } else if (url) {
                  showNotice('error', 'Lütfen http:// veya https:// ile başlayan geçerli bir URL girin.')
                }
              }}
              title="Bağlantı Ekle"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm transition"
            >
              🔗 Link
            </button>
            <div className="border-l border-outline/40 mx-1"></div>
            <button
              onClick={() => {
                if (editorRef.current) {
                  const range = document.createRange()
                  range.selectNodeContents(editorRef.current)
                  const sel = window.getSelection()
                  sel.removeAllRanges()
                  sel.addRange(range)
                }
              }}
              title="Tümünü Seç"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm transition"
            >
              ⊞ Tümü
            </button>
          </div>

          {/* İçeriği Düzenlenebilir Alan (imleç zıplamasını önlemek için uncontrolled ref) */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) =>
              setWelcomeMessage((prev) => ({ ...prev, description: e.currentTarget.innerHTML }))
            }
            onClick={(e) => e.currentTarget.focus()}
            className="w-full px-4 py-2 rounded-b border border-outline border-t-0 bg-surface-container text-on-surface focus:outline-none focus:border-primary min-h-[150px] focus:ring-1 focus:ring-primary/20 overflow-auto"
            style={{ userSelect: 'text' }}
          />
        </div>

        {/* Ön İzleme */}
        <div className="bg-surface-container p-4 rounded border border-outline/50 space-y-2">
          <h3 className="text-xs font-semibold text-on-surface-variant">Ön İzleme</h3>
          <div className="space-y-1">
            <p className="text-lg font-bold text-on-surface">{welcomeMessage.title}</p>
            <p className="text-sm text-on-surface-variant">{welcomeMessage.subtitle}</p>
            {welcomeMessage.description && (
              <div
                className="text-xs text-on-surface-variant mt-2 prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(welcomeMessage.description) }}
              />
            )}
          </div>
        </div>

        {/* Butonlar */}
        <div className="flex gap-3 pt-4">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition disabled:opacity-50"
          >
            {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
          <button
            onClick={loadWelcomeMessage}
            className="px-4 py-2 border border-outline text-on-surface rounded hover:bg-surface-container-high transition"
          >
            İptal
          </button>
        </div>
      </div>
    </div>
  )
}

export default WelcomeMessagePanel
