import { useState } from 'react'

const SurveyResponsesPanel = ({ responses, users, surveyConfig, onRefresh, onDeleteResponse }) => {
  const [expanded, setExpanded] = useState(null)
  const questions = Array.isArray(surveyConfig?.questions) ? surveyConfig.questions : []
  const videosList = Array.isArray(surveyConfig?.videos) ? surveyConfig.videos : []

  const getQuestionLabel = (key) => {
    const match = questions.find(q => q.id === key)
    return match?.label || key
  }

  const getVideoLabel = (stageNum) => {
    const video = videosList[stageNum - 1]
    return video?.label || `Video ${stageNum}`
  }

  const handleDeleteResponse = (idx, userEmail) => {
    if (window.confirm(`${userEmail} kullanıcısının anket yanıtını silmek istediğinize emin misiniz?`)) {
      onDeleteResponse?.(idx)
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h2 className="text-2xl font-bold">Anket Yanıtları</h2>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition flex items-center gap-2 text-sm"
          >
            <span className="material-symbols-rounded text-base">refresh</span>
            Verileri Yenile
          </button>
        )}
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-900 dark:text-blue-200">
          <strong>Toplam Yanıt:</strong> {responses.length}
        </p>
      </div>

      <div className="space-y-2 max-h-[600px] overflow-y-auto">
        {responses.length === 0 ? (
          <p className="text-on-surface-variant text-center py-8">Henüz yanıt alınmadı</p>
        ) : (
          responses.map((resp, idx) => {
            const user = users.find(u => u.uid === (resp.userRef || resp.uid))
            const answers = resp.answers && typeof resp.answers === 'object' ? resp.answers : {}
            const isOpen = expanded === idx

            return (
              <div key={idx} className="bg-surface-container rounded-lg border border-outline/40 text-sm">
                <button
                  onClick={() => setExpanded(isOpen ? null : idx)}
                  className="w-full flex justify-between items-center px-4 py-3"
                >
                  <div className="text-left">
                    <p className="font-medium">{user?.fullName || 'Bilinmiyor'} ({user?.age || '-'} yaş)</p>
                    <p className="text-xs text-on-surface-variant">
                      Eğitim: {user?.education || '-'} | Gelir: {user?.income || '-'}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {user?.email || resp.userEmail || 'Bilinmiyor'}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Grup: {user?.group || '-'} | Kategori: {user?.type || '-'}
                    </p>
                    {user?.createdAt && (
                      <p className="text-xs text-on-surface-variant">
                        Kayıt: {new Date(user.createdAt.seconds ? user.createdAt.seconds * 1000 : user.createdAt).toLocaleString('tr-TR')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-on-surface-variant">
                    <span className="text-xs">#{idx + 1}</span>
                    <span className="material-symbols-rounded text-base">{isOpen ? 'expand_less' : 'expand_more'}</span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 space-y-2">
                    <p><strong>Nihai Sonuç:</strong> {resp.finalResult || resp.choice || '-'}</p>
                    <p>
                      <strong>Yanıt Tarihi:</strong>{' '}
                      {resp.submittedAt ? new Date(resp.submittedAt.seconds ? resp.submittedAt.seconds * 1000 : resp.submittedAt).toLocaleString('tr-TR') : '-'}
                    </p>

                    {resp.videoChoices && Object.keys(resp.videoChoices).length > 0 && (
                      <div className="pt-2 border-t border-outline/40">
                        <strong>Video Seçimleri:</strong>
                        <div className="mt-2 overflow-x-auto">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr className="bg-surface-dim">
                                <th className="border border-outline/40 px-2 py-1 text-left">Aşama</th>
                                <th className="border border-outline/40 px-2 py-1 text-left">Soru</th>
                                <th className="border border-outline/40 px-2 py-1 text-left">Seçim</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Object.entries(resp.videoChoices)
                                .filter(([key]) => key.startsWith('choice_'))
                                .sort(([a], [b]) => {
                                  const numA = parseInt(a.split('_')[1])
                                  const numB = parseInt(b.split('_')[1])
                                  return numA - numB
                                })
                                .map(([key, choice]) => {
                                  const stageNum = parseInt(key.split('_')[1])
                                  const video = videosList[stageNum - 1]
                                  const videoLabel = video?.label || `Video ${stageNum}`
                                  const videoQuestion = video?.generalQuestion || video?.question || video?.description || '-'
                                  return (
                                    <tr key={key}>
                                      <td className="border border-outline/40 px-2 py-1">{stageNum}. {videoLabel}</td>
                                      <td className="border border-outline/40 px-2 py-1">{videoQuestion}</td>
                                      <td className="border border-outline/40 px-2 py-1">{choice}</td>
                                    </tr>
                                  )
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    <div className="pt-2 border-t border-outline/40">
                      <strong>Anket Cevapları:</strong>
                      {Object.keys(answers).length === 0 ? (
                        <p className="text-xs text-on-surface-variant mt-1">-</p>
                      ) : (
                        <div className="mt-2 overflow-x-auto">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr className="bg-surface-dim">
                                <th className="border border-outline/40 px-2 py-1 text-left">Soru</th>
                                <th className="border border-outline/40 px-2 py-1 text-left">Cevap</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Object.entries(answers).map(([key, value]) => (
                                <tr key={key}>
                                  <td className="border border-outline/40 px-2 py-1">{getQuestionLabel(key)}</td>
                                  <td className="border border-outline/40 px-2 py-1">{String(value)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 flex gap-2">
                      <button
                        onClick={() => handleDeleteResponse(idx, user?.email || resp.userEmail || 'Bilinmiyor')}
                        className="flex items-center gap-1 px-3 py-1.5 bg-red-500/80 text-white text-xs rounded hover:bg-red-600 transition"
                      >
                        <span className="material-symbols-rounded text-sm">delete</span>
                        Sil
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default SurveyResponsesPanel
