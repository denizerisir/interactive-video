import { useCallback, useEffect, useState } from 'react';
import { getAllUsers, getSurveyConfig, getSurveyResponses } from '../services/database.service.js';

const SurveyResponsesPanel = () => {
  const [responses, setResponses] = useState([]);
  const [users, setUsers] = useState([]);
  const [surveyConfigs, setSurveyConfigs] = useState({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [resp, allUsers, configTumu, configKontrol, configDeney] = await Promise.all([
        getSurveyResponses(),
        getAllUsers(),
        getSurveyConfig('Tümü'),
        getSurveyConfig('Kontrol'),
        getSurveyConfig('Deney'),
      ]);

      const configs = {
        'Tümü': configTumu,
        'Kontrol': configKontrol,
        'Deney': configDeney,
      };
      setSurveyConfigs(configs);
      setUsers(allUsers || []);

      const enrichedResponses = (resp || []).map(response => {
        const userData = allUsers?.find(u => u.uid === (response.userRef || response.uid));
        const videoChoices = {};
        if (userData) {
          for (let i = 1; i <= 15; i++) {
            const choiceKey = `choice_${i}`;
            if (userData[choiceKey]) {
              videoChoices[choiceKey] = userData[choiceKey];
            }
          }
        }
        return {
          ...response,
          videoChoices: videoChoices,
          videoProgress: userData?.videoProgress || null,
        };
      });
      setResponses(enrichedResponses);

    } catch (error) {
      console.error("Failed to load survey responses data:", error);
      alert('Anket yanıt verileri yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);


  const commonQuestions = Array.isArray(surveyConfigs['Tümü']?.questions)
    ? surveyConfigs['Tümü'].questions
    : [];

  const getQuestionLabel = (key) => {
    const match = commonQuestions.find(q => q.id === key);
    return match?.label || key;
  };

  const questionOrderMap = new Map();
  commonQuestions.forEach((q, index) => {
    if (q?.id) {
      questionOrderMap.set(q.id, index);
    }
  });

  const sortAnswersByQuestionOrder = (entries) => {
    return entries.sort(([keyA], [keyB]) => {
      const orderA = questionOrderMap.has(keyA) ? questionOrderMap.get(keyA) : Number.POSITIVE_INFINITY;
      const orderB = questionOrderMap.has(keyB) ? questionOrderMap.get(keyB) : Number.POSITIVE_INFINITY;
      if (orderA !== orderB) return orderA - orderB;
      return keyA.localeCompare(keyB);
    });
  };

  const getVideosForGroup = (groupName) => {
    const config = surveyConfigs?.[groupName] || surveyConfigs?.['Tümü'];
    return Array.isArray(config?.videos) ? config.videos : [];
  };

  const getVideoLabel = (stageNum, videosForGroup) => {
    const video = videosForGroup[stageNum - 1];
    return video?.label || `Video ${stageNum}`;
  };

  const handleDeleteResponse = async (idx, userEmail) => {
    if (window.confirm(`${userEmail} kullanıcısının anket yanıtını silmek istediğinize emin misiniz?`)) {
      try {
        const responseToDelete = responses[idx];
        if (!responseToDelete) return;

        const responseDocId = responseToDelete.uid || responseToDelete.id || responseToDelete.responseId || responseToDelete.userRef;
        if (!responseDocId) {
          console.error('Silme başarısız: response id bulunamadı', responseToDelete);
          return;
        }

        const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
        const db = getFirestore();
        await deleteDoc(doc(db, 'surveys', 'current', 'responses', responseDocId));

        await loadData();
      } catch (error) {
        console.error('Yanıt silme hatası', error);
        alert('Yanıt silinirken hata oluştu. Konsolu kontrol edin.');
      }
    }
  };

  const buildCsv = () => {
    const maxChoiceIndex = responses.reduce((max, resp) => {
      const keys = resp.videoChoices ? Object.keys(resp.videoChoices) : []
      const stageNums = keys
        .filter(k => k.startsWith('choice_'))
        .map(k => parseInt(k.split('_')[1], 10))
        .filter(Number.isFinite)
      const localMax = stageNums.length ? Math.max(...stageNums) : 0
      return Math.max(max, localMax)
    }, 0)

    const choiceHeaders = []
    for (let i = 1; i <= maxChoiceIndex; i++) {
      choiceHeaders.push(`Aşama ${i} Video`)
      choiceHeaders.push(`Aşama ${i} Seçim`)
    }

    const baseHeaders = ['Ad Soyad', 'E-posta', 'Grup', 'Kategori', 'Yaş', 'Eğitim', 'Gelir', 'Nihai Sonuç', 'Yanıt Tarihi']
    const questionHeaders = commonQuestions.map((q, idx) => q.label || q.id || `Soru ${idx + 1}`)
    const headers = [...baseHeaders, ...questionHeaders, ...choiceHeaders]

    const escapeCsv = (value) => {
      if (value === null || value === undefined) return ''
      const str = String(value)
      if (/[",\n]/.test(str)) {
        return '"' + str.replace(/"/g, '""') + '"'
      }
      return str
    }

    const rows = responses.map(resp => {
      const user = users.find(u => u.uid === (resp.userRef || resp.uid)) || {}
      const groupName = user.group || resp.group || 'Tümü'
      const videosForGroup = getVideosForGroup(groupName)
      const answers = resp.answers && typeof resp.answers === 'object' ? resp.answers : {}

      const baseValues = [
        user.fullName || '-',
        user.email || resp.userEmail || '-',
        user.group || resp.group || '-',
        user.type || '-',
        user.age || '-',
        user.education || '-',
        user.income || '-',
        resp.finalResult || resp.choice || '-',
        resp.submittedAt ? new Date(resp.submittedAt.seconds ? resp.submittedAt.seconds * 1000 : resp.submittedAt).toLocaleString('tr-TR') : '-',
      ]

      const orderedAnswers = sortAnswersByQuestionOrder(Object.entries(answers)).map(([, value]) => value ?? '')

      const choiceValues = []
      for (let i = 1; i <= maxChoiceIndex; i++) {
        const choiceKey = `choice_${i}`
        const videoLabel = getVideoLabel(i, videosForGroup)
        choiceValues.push(videoLabel)
        choiceValues.push(resp.videoChoices?.[choiceKey] || '')
      }

      return [...baseValues, ...orderedAnswers, ...choiceValues].map(escapeCsv).join(',')
    })

    return [headers.map(escapeCsv).join(','), ...rows].join('\r\n')
  }

  const downloadCsv = () => {
    const csvContent = buildCsv()
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'anket-yanitlari.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <div className="p-6 text-center">Yanıtlar yükleniyor...</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h2 className="text-2xl font-bold">Anket Yanıtları</h2>
        <button
          onClick={loadData}
          className="px-3 py-2 bg-primary text-white rounded hover:bg-opacity-90 transition flex items-center gap-2 text-sm"
        >
          <span className="material-symbols-rounded text-base">refresh</span>
          Verileri Yenile
        </button>
        <button
          onClick={downloadCsv}
          className="px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition flex items-center gap-2 text-sm"
        >
          <span className="material-symbols-rounded text-base">download</span>
          Excel İndir (CSV)
        </button>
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
            const groupName = user?.group || resp.group || 'Tümü'
            const videosForGroup = getVideosForGroup(groupName)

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
                    {/* <p><strong>Nihai Sonuç:</strong> {resp.finalResult || resp.choice || '-'}</p> */}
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
                                  const video = videosForGroup[stageNum - 1]
                                  const videoLabel = getVideoLabel(stageNum, videosForGroup)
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
                              {sortAnswersByQuestionOrder(Object.entries(answers)).map(([key, value]) => {
                                // Find the question object for this key
                                const questionObj = commonQuestions.find(q => q.id === key);
                                // Prefer .title, fallback to .label, then key
                                const questionTitle = questionObj?.title || questionObj?.label || key;
                                return (
                                  <tr key={key}>
                                    <td className="border border-outline/40 px-2 py-1">{questionTitle}</td>
                                    <td className="border border-outline/40 px-2 py-1">{String(value)}</td>
                                  </tr>
                                );
                              })}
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
  );
};

export default SurveyResponsesPanel;
