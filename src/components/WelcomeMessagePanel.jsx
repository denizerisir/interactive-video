import { useEffect, useState, useCallback } from 'react'
import { getWelcomeMessage, saveWelcomeMessage } from '../services/database.service.js'

const WelcomeMessagePanel = () => {
  const [welcomeMessage, setWelcomeMessage] = useState({
    title: 'İnteraktif Video',
    subtitle: 'Hoş Geldiniz',
    description: ''
  })
  const [loading, setLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const loadWelcomeMessage = useCallback(async () => {
    setLoading(true)
    try {
      const message = await getWelcomeMessage()
      if (message) {
        setWelcomeMessage(message)
      }
    } catch (error) {
      console.error("Error loading welcome message:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadWelcomeMessage()
  }, [loadWelcomeMessage])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await saveWelcomeMessage(welcomeMessage)
      alert('✅ Giriş Açıklaması kaydedildi!')
    } catch (error) {
      alert('Hata: ' + error.message)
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
                if (selection.toString()) {
                  document.execCommand('removeFormat')
                } else {
                  alert('Lütfen normal yapmak istediğiniz metni seçin')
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
              onClick={() => document.execCommand('createLink', false, prompt('URL girin:'))}
              title="Bağlantı Ekle"
              className="px-3 py-1 bg-outline text-on-surface rounded hover:bg-outline/70 text-sm transition"
            >
              🔗 Link
            </button>
            <div className="border-l border-outline/40 mx-1"></div>
            <button
              onClick={() => {
                const editor = document.querySelector('[contenteditable]')
                if (editor) {
                  const range = document.createRange()
                  range.selectNodeContents(editor)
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

          {/* İçeriği Düzenlenebilir Alan */}
          <div
            contentEditable
            suppressContentEditableWarning
            onInput={(e) =>
              setWelcomeMessage({ ...welcomeMessage, description: e.currentTarget.innerHTML })
            }
            onClick={(e) => e.currentTarget.focus()}
            dangerouslySetInnerHTML={{ __html: welcomeMessage.description }}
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
                dangerouslySetInnerHTML={{ __html: welcomeMessage.description }}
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
