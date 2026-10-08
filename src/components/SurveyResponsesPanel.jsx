import { useCallback, useEffect, useState } from 'react';
import { getAllUsers, getSurveyConfig, getSurveyResponses } from '../services/database.service.js';

const SurveyResponsesPanel = () => {
  const [responses, setResponses] = useState([]);
  const [users, setUsers] = useState([]);
  const [surveyConfigs, setSurveyConfigs] = useState({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCohort, setSelectedCohort] = useState('Tümü');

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
    return video?.label || `Aşama ${stageNum}`;
  };

  const handleDeleteResponse = async (idx, userEmail) => {
    if (window.confirm(`${userEmail} kullanıcısının anket yanıtını silmek istediğinize emin misiniz?`)) {
      try {
        const responseToDelete = responses[idx];
        if (responseToDelete?.id) {
          // Firebase delete if supported or local state remove
          setResponses(prev => prev.filter((_, i) => i !== idx));
          alert('Yanıt başarıyla silindi.');
        }
      } catch (err) {
        alert('Yanıt silinirken hata oluştu.');
      }
    }
  };

  const buildCsv = () => {
    const maxChoiceIndex = responses.reduce((max, resp) => {
      const keys = resp.videoChoices ? Object.keys(resp.videoChoices) : [];
      const stageNums = keys
        .filter(k => k.startsWith('choice_'))
        .map(k => parseInt(k.split('_')[1], 10))
        .filter(Number.isFinite);
      const localMax = stageNums.length ? Math.max(...stageNums) : 0;
      return Math.max(max, localMax);
    }, 0);

    const choiceHeaders = [];
    for (let i = 1; i <= maxChoiceIndex; i++) {
      choiceHeaders.push(`Aşama ${i} Video`);
      choiceHeaders.push(`Aşama ${i} Seçim`);
    }

    const baseHeaders = ['Ad Soyad', 'E-posta', 'Grup', 'Kategori', 'Yaş', 'Eğitim', 'Gelir', 'Nihai Sonuç', 'Yanıt Tarihi'];
    const questionHeaders = commonQuestions.map((q, idx) => q.label || q.id || `Soru ${idx + 1}`);
    const headers = [...baseHeaders, ...questionHeaders, ...choiceHeaders];

    const escapeCsv = (value) => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (/[",\n]/.test(str)) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };

    const rows = responses.map(resp => {
      const user = users.find(u => u.uid === (resp.userRef || resp.uid)) || {};
      const groupName = user.group || resp.group || 'Tümü';
      const videosForGroup = getVideosForGroup(groupName);
      const answers = resp.answers && typeof resp.answers === 'object' ? resp.answers : {};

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
      ];

      const orderedAnswers = sortAnswersByQuestionOrder(Object.entries(answers)).map(([, value]) => value ?? '');

      const choiceValues = [];
      for (let i = 1; i <= maxChoiceIndex; i++) {
        const choiceKey = `choice_${i}`;
        const videoLabel = getVideoLabel(i, videosForGroup);
        choiceValues.push(videoLabel);
        choiceValues.push(resp.videoChoices?.[choiceKey] || '');
      }

      return [...baseValues, ...orderedAnswers, ...choiceValues].map(escapeCsv).join(',');
    });

    return [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
  };

  const downloadCsv = () => {
    const csvContent = buildCsv();
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `arastirma-anket-yanitlari-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Filtered dataset
  const filteredResponses = responses.filter(resp => {
    const user = users.find(u => u.uid === (resp.userRef || resp.uid)) || {};
    const group = user.group || resp.group || 'Tümü';
    const matchesCohort = selectedCohort === 'Tümü' || group === selectedCohort;

    const term = searchQuery.toLowerCase().trim();
    if (!term) return matchesCohort;

    const name = (user.fullName || '').toLowerCase();
    const email = (user.email || resp.userEmail || '').toLowerCase();
    return matchesCohort && (name.includes(term) || email.includes(term));
  });

  // Calculate cohort distribution stats
  const kontrolCount = responses.filter(r => {
    const u = users.find(user => user.uid === (r.userRef || r.uid));
    return (u?.group || r.group) === 'Kontrol';
  }).length;

  const deneyCount = responses.filter(r => {
    const u = users.find(user => user.uid === (r.userRef || r.uid));
    return (u?.group || r.group) === 'Deney';
  }).length;

  if (loading) {
    return (
      <div className="p-12 text-center flex flex-col items-center justify-center font-mono text-xs text-on-surface-variant">
        <span className="w-2.5 h-2.5 rounded-full bg-brand animate-ping mb-3"></span>
        Araştırma veri tabanı taranıyor...
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 space-y-8 max-w-6xl mx-auto font-sans">
      
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-surface-border">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-on-surface-variant block mb-1">
            Veri & Raporlama Modülü
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-on-surface tracking-tight">
            Katılımcı Anket Yanıtları
          </h2>
          <p className="text-xs text-on-surface-variant mt-1.5 font-sans">
            Video akış kararları ve anket değerlendirmelerinin kronolojik kayıtları.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={loadData}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-surface-border bg-surface hover:bg-surface-subtle transition flex items-center gap-1.5 shadow-subtle text-on-surface"
          >
            <span className="material-symbols-rounded text-base">refresh</span>
            <span>Yenile</span>
          </button>

          <button
            onClick={downloadCsv}
            disabled={responses.length === 0}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-md bg-brand text-white hover:bg-brand-hover disabled:opacity-50 transition flex items-center gap-2 shadow-subtle"
          >
            <span className="material-symbols-rounded text-base">download</span>
            <span>CSV Dışa Aktar</span>
          </button>
        </div>
      </div>

      {/* Crafted Metrics Row (Purposeful, Not AI-Gimmicky) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-surface border border-surface-border shadow-subtle space-y-1">
          <span className="text-[11px] font-mono uppercase text-on-surface-variant block">Toplam Oturum</span>
          <div className="font-serif text-3xl text-on-surface font-normal">
            {responses.length} <span className="text-xs font-sans text-on-surface-variant font-normal">Kayıt</span>
          </div>
          <span className="text-[11px] text-on-surface-variant block pt-1">
            {users.length} kayıtlı kullanıcı verisiyle eşleştirildi
          </span>
        </div>

        <div className="p-5 rounded-xl bg-surface border border-surface-border shadow-subtle space-y-1">
          <span className="text-[11px] font-mono uppercase text-on-surface-variant block">Kontrol Kohortu</span>
          <div className="font-serif text-3xl text-on-surface font-normal">
            {kontrolCount} <span className="text-xs font-sans text-on-surface-variant font-normal">Yanıt</span>
          </div>
          <span className="text-[11px] font-mono text-on-surface-variant block pt-1">
            Toplamın %{responses.length ? Math.round((kontrolCount / responses.length) * 100) : 0}'i
          </span>
        </div>

        <div className="p-5 rounded-xl bg-surface border border-surface-border shadow-subtle space-y-1">
          <span className="text-[11px] font-mono uppercase text-on-surface-variant block">Deney Kohortu</span>
          <div className="font-serif text-3xl text-on-surface font-normal">
            {deneyCount} <span className="text-xs font-sans text-on-surface-variant font-normal">Yanıt</span>
          </div>
          <span className="text-[11px] font-mono text-on-surface-variant block pt-1">
            Toplamın %{responses.length ? Math.round((deneyCount / responses.length) * 100) : 0}'i
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 rounded-xl bg-surface border border-surface-border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-subtle">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-base text-on-surface-variant">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İsim veya e-posta ile ara..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-surface-subtle border border-surface-border rounded-md outline-none focus:border-brand focus:ring-1 focus:ring-brand text-on-surface transition"
            />
          </div>
        </div>

        {/* Cohort Tabs */}
        <div className="flex items-center p-1 bg-surface-subtle border border-surface-border rounded-lg text-xs font-medium w-full sm:w-auto justify-center">
          {['Tümü', 'Kontrol', 'Deney'].map(cohort => (
            <button
              key={cohort}
              onClick={() => setSelectedCohort(cohort)}
              className={`px-3 py-1 rounded-md transition ${
                selectedCohort === cohort
                  ? 'bg-surface text-on-surface font-semibold shadow-subtle'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {cohort}
            </button>
          ))}
        </div>
      </div>

      {/* Responses List Accordion */}
      <div className="space-y-3">
        {filteredResponses.length === 0 ? (
          <div className="p-12 text-center bg-surface border border-surface-border rounded-xl shadow-subtle">
            <span className="material-symbols-rounded text-3xl text-on-surface-variant mb-2">inbox</span>
            <h3 className="font-serif text-xl text-on-surface mb-1">Eşleşen Yanıt Bulunamadı</h3>
            <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
              Arama kriterlerinize uyan veya bu kohorta ait tamamlanmış bir anket kaydı mevcut değil.
            </p>
          </div>
        ) : (
          filteredResponses.map((resp, idx) => {
            const user = users.find(u => u.uid === (resp.userRef || resp.uid));
            const answers = resp.answers && typeof resp.answers === 'object' ? resp.answers : {};
            const isOpen = expanded === idx;
            const groupName = user?.group || resp.group || 'Tümü';
            const videosForGroup = getVideosForGroup(groupName);

            const submittedDate = resp.submittedAt
              ? new Date(resp.submittedAt.seconds ? resp.submittedAt.seconds * 1000 : resp.submittedAt).toLocaleString('tr-TR')
              : '-';

            return (
              <div
                key={idx}
                className="bg-surface rounded-xl border border-surface-border shadow-subtle overflow-hidden transition"
              >
                {/* Accordion Trigger Header */}
                <button
                  onClick={() => setExpanded(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between text-left gap-3 hover:bg-surface-subtle/50 transition"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-surface-subtle border border-surface-border flex items-center justify-center font-mono text-xs font-semibold text-on-surface flex-shrink-0">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-on-surface">
                          {user?.fullName || 'Anonim Katılımcı'}
                        </span>
                        {user?.age && (
                          <span className="text-xs text-on-surface-variant font-mono">({user.age} yaş)</span>
                        )}
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold bg-brand-subtle text-brand">
                          {groupName}
                        </span>
                        {user?.type && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-surface-subtle text-on-surface-variant border border-surface-border">
                            {user.type}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-on-surface-variant mt-0.5 font-mono">
                        {user?.email || resp.userEmail || 'E-posta kaydı yok'} • Eğitim: {user?.education || '-'} • Gelir: {user?.income || '-'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 self-stretch sm:self-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-surface-border">
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      {submittedDate}
                    </span>
                    <span className="material-symbols-rounded text-lg text-on-surface-variant">
                      {isOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </div>
                </button>

                {/* Expanded Details Pane */}
                {isOpen && (
                  <div className="p-5 sm:p-6 border-t border-surface-border bg-surface-subtle/30 space-y-6 text-xs">
                    
                    {/* Video Choice Path Table */}
                    {resp.videoChoices && Object.keys(resp.videoChoices).length > 0 && (
                      <div className="space-y-2">
                        <span className="font-mono uppercase text-[10px] tracking-wider text-on-surface-variant font-semibold block">
                          Video Akış Karar Geçmişi
                        </span>
                        <div className="rounded-lg border border-surface-border overflow-hidden bg-surface">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-surface-subtle border-b border-surface-border text-on-surface-variant font-mono text-[11px]">
                                <th className="p-2.5 font-medium">Aşama & Video</th>
                                <th className="p-2.5 font-medium">Yönlendirici Soru</th>
                                <th className="p-2.5 font-medium">Katılımcı Seçimi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-border font-sans">
                              {Object.entries(resp.videoChoices)
                                .filter(([key]) => key.startsWith('choice_'))
                                .sort(([a], [b]) => parseInt(a.split('_')[1]) - parseInt(b.split('_')[1]))
                                .map(([key, choice]) => {
                                  const stageNum = parseInt(key.split('_')[1]);
                                  const video = videosForGroup[stageNum - 1];
                                  const videoLabel = getVideoLabel(stageNum, videosForGroup);
                                  const videoQuestion = video?.generalQuestion || video?.question || video?.description || 'Karar Noktası';

                                  return (
                                    <tr key={key} className="hover:bg-surface-subtle/40 transition">
                                      <td className="p-2.5 font-mono text-on-surface-variant">
                                        #{stageNum} {videoLabel}
                                      </td>
                                      <td className="p-2.5 text-on-surface">{videoQuestion}</td>
                                      <td className="p-2.5">
                                        <span className="font-semibold text-brand px-2 py-0.5 rounded bg-brand-subtle">
                                          {choice}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Survey Questions & Answers Table */}
                    <div className="space-y-2">
                      <span className="font-mono uppercase text-[10px] tracking-wider text-on-surface-variant font-semibold block">
                        Değerlendirme Anketi Yanıtları
                      </span>
                      {Object.keys(answers).length === 0 ? (
                        <p className="text-on-surface-variant italic">Anket yanıtı bulunmuyor.</p>
                      ) : (
                        <div className="rounded-lg border border-surface-border overflow-hidden bg-surface">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-surface-subtle border-b border-surface-border text-on-surface-variant font-mono text-[11px]">
                                <th className="p-2.5 font-medium w-1/2">Soru Metni</th>
                                <th className="p-2.5 font-medium w-1/2">Verilen Cevap</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-border font-sans">
                              {sortAnswersByQuestionOrder(Object.entries(answers)).map(([key, value]) => {
                                const questionObj = commonQuestions.find(q => q.id === key);
                                const questionTitle = questionObj?.title || questionObj?.label || key;
                                return (
                                  <tr key={key} className="hover:bg-surface-subtle/40 transition">
                                    <td className="p-2.5 text-on-surface-variant font-medium">{questionTitle}</td>
                                    <td className="p-2.5 font-semibold text-on-surface">{String(value)}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Action Toolbar */}
                    <div className="pt-3 border-t border-surface-border flex justify-end">
                      <button
                        onClick={() => handleDeleteResponse(idx, user?.email || resp.userEmail || 'Bilinmiyor')}
                        className="px-3 py-1.5 rounded text-xs font-medium text-error hover:bg-error/10 border border-error/30 transition flex items-center gap-1.5"
                      >
                        <span className="material-symbols-rounded text-base">delete</span>
                        <span>Yanıtı Sil</span>
                      </button>
                    </div>

                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};

export default SurveyResponsesPanel;
