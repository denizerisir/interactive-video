import { useCallback, useEffect, useState } from 'react';
import { deleteSurveyResponse, getAllUsers, getSurveyConfig, getSurveyResponses } from '../services/database.service.js';

const SurveyResponsesPanel = () => {
  const [responses, setResponses] = useState([]);
  const [users, setUsers] = useState([]);
  const [surveyConfigs, setSurveyConfigs] = useState({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCohort, setSelectedCohort] = useState('Tümü');
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteStatus, setDeleteStatus] = useState({});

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

  const executeDelete = async (targetUserId) => {
    if (!targetUserId) return;
    setDeletingId(targetUserId);
    setDeleteStatus(prev => ({ ...prev, [targetUserId]: null }));

    try {
      await deleteSurveyResponse(targetUserId);
      setDeleteStatus(prev => ({ ...prev, [targetUserId]: { status: 'success', message: 'Yanıt silindi' } }));
      setConfirmingId(null);
      setDeletingId(null);

      setTimeout(() => {
        setResponses(prev => prev.filter(r => (r.userRef || r.uid) !== targetUserId));
        setUsers(prev => prev.map(u => u.uid === targetUserId ? { ...u, survey: null, surveySummary: null, lastSurveyId: null, videoProgress: null } : u));
      }, 700);

    } catch (err) {
      setDeletingId(null);
      setDeleteStatus(prev => ({ ...prev, [targetUserId]: { status: 'error', message: err.message || 'Silme başarısız' } }));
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

  const abCount = responses.filter(r => {
    const u = users.find(user => user.uid === (r.userRef || r.uid));
    return (u?.type || r.type) === 'AB';
  }).length;

  const c1Count = responses.filter(r => {
    const u = users.find(user => user.uid === (r.userRef || r.uid));
    return (u?.type || r.type) === 'C1';
  }).length;

  // Compute Stage Decisions analytics across filtered responses
  const stageAnalytics = (() => {
    const stageMap = {};
    filteredResponses.forEach(r => {
      if (r.videoChoices) {
        Object.entries(r.videoChoices).forEach(([key, choice]) => {
          if (key.startsWith('choice_') && choice) {
            const num = parseInt(key.split('_')[1], 10);
            if (!stageMap[num]) stageMap[num] = {};
            stageMap[num][choice] = (stageMap[num][choice] || 0) + 1;
          }
        });
      }
    });
    return Object.entries(stageMap).map(([stageNum, counts]) => {
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const items = Object.entries(counts).map(([name, count]) => ({
        name,
        count,
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
      })).sort((a, b) => b.count - a.count);
      return { stageNum: parseInt(stageNum, 10), total, items };
    }).sort((a, b) => a.stageNum - b.stageNum);
  })();

  // Compute Likert / Rating Questions Analytics
  const likertAnalytics = commonQuestions
    .filter(q => ['likert', 'scale', 'rating'].includes(q.type) || q.type === 'number')
    .map(q => {
      const scores = [];
      const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      filteredResponses.forEach(r => {
        const ans = r.answers?.[q.id];
        if (ans !== undefined && ans !== null && ans !== '') {
          const num = Number(ans);
          if (!isNaN(num) && num >= 1 && num <= 5) {
            scores.push(num);
            distribution[Math.round(num)] = (distribution[Math.round(num)] || 0) + 1;
          }
        }
      });
      const avg = scores.length > 0 ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '-';
      return {
        id: q.id,
        title: q.title || q.label,
        avg,
        total: scores.length,
        distribution,
      };
    });

  const [activeView, setActiveView] = useState('list'); // 'list' | 'analytics'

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
            Video akış kararları ve anket değerlendirmelerinin kronolojik kayıtları ve görsel analitiği.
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

      {/* Crafted Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-surface border border-surface-border shadow-subtle space-y-1">
          <span className="text-[11px] font-mono uppercase text-on-surface-variant block">Toplam Oturum</span>
          <div className="font-serif text-3xl text-on-surface font-normal">
            {responses.length} <span className="text-xs font-sans text-on-surface-variant font-normal">Kayıt</span>
          </div>
          <span className="text-[11px] text-on-surface-variant block pt-1">
            {users.length} kayıtlı kullanıcı verisi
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

        <div className="p-5 rounded-xl bg-surface border border-surface-border shadow-subtle space-y-1">
          <span className="text-[11px] font-mono uppercase text-on-surface-variant block">SES Denge (AB / C1)</span>
          <div className="font-serif text-3xl text-on-surface font-normal">
            {abCount} <span className="text-xs font-sans text-on-surface-variant">/ {c1Count}</span>
          </div>
          <span className="text-[11px] font-mono text-on-surface-variant block pt-1">
            %{responses.length ? Math.round((abCount / (abCount + c1Count || 1)) * 100) : 0} AB Grubu
          </span>
        </div>
      </div>

      {/* Navigation View Switcher (Individual List vs Visual Analytics) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-surface-border pb-3">
        <div className="flex items-center gap-2 p-1 bg-surface-subtle border border-surface-border rounded-lg text-xs font-medium">
          <button
            onClick={() => setActiveView('list')}
            className={`px-4 py-2 rounded-md transition flex items-center gap-2 ${
              activeView === 'list'
                ? 'bg-surface text-on-surface font-semibold shadow-subtle'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-rounded text-base">format_list_bulleted</span>
            <span>Katılımcı Kayıtları ({filteredResponses.length})</span>
          </button>
          <button
            onClick={() => setActiveView('analytics')}
            className={`px-4 py-2 rounded-md transition flex items-center gap-2 ${
              activeView === 'analytics'
                ? 'bg-surface text-on-surface font-semibold shadow-subtle'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-rounded text-base">analytics</span>
            <span>Görsel İstatistik & Karar Ağacı</span>
          </button>
        </div>

        {/* Cohort Tabs & Search (for both views) */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {activeView === 'list' && (
            <div className="relative w-full sm:w-64">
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
          )}

          <div className="flex items-center p-1 bg-surface-subtle border border-surface-border rounded-lg text-xs font-medium">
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
      </div>

      {/* VIEW 1: VISUAL ANALYTICS & DECISION TREE BREAKDOWN */}
      {activeView === 'analytics' && (
        <div className="space-y-6">
          
          {/* 1. Kohort ve Demografik Katman Denge Dağılımı */}
          <div className="p-6 bg-surface rounded-xl border border-surface-border shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm text-on-surface">Deneysel Kohort & Katman Dengesi</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">Kontrol vs Deney ve AB vs C1 ardışık dağılım dengesi</p>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-subtle border border-surface-border text-on-surface-variant">
                {selectedCohort} Kohortu
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {/* Kontrol vs Deney Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span>Kontrol (%{responses.length ? Math.round((kontrolCount / responses.length) * 100) : 0})</span>
                  <span>Deney (%{responses.length ? Math.round((deneyCount / responses.length) * 100) : 0})</span>
                </div>
                <div className="h-3 w-full bg-surface-subtle rounded-full overflow-hidden flex border border-surface-border">
                  <div
                    className="bg-brand h-full transition-all duration-300"
                    style={{ width: `${responses.length ? (kontrolCount / responses.length) * 100 : 50}%` }}
                    title={`Kontrol: ${kontrolCount}`}
                  />
                  <div
                    className="bg-sky-400 h-full transition-all duration-300"
                    style={{ width: `${responses.length ? (deneyCount / responses.length) * 100 : 50}%` }}
                    title={`Deney: ${deneyCount}`}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-on-surface-variant">
                  <span>{kontrolCount} Katılımcı</span>
                  <span>{deneyCount} Katılımcı</span>
                </div>
              </div>

              {/* AB vs C1 Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span>AB Katmanı (%{abCount + c1Count ? Math.round((abCount / (abCount + c1Count)) * 100) : 0})</span>
                  <span>C1 Katmanı (%{abCount + c1Count ? Math.round((c1Count / (abCount + c1Count)) * 100) : 0})</span>
                </div>
                <div className="h-3 w-full bg-surface-subtle rounded-full overflow-hidden flex border border-surface-border">
                  <div
                    className="bg-emerald-500 h-full transition-all duration-300"
                    style={{ width: `${abCount + c1Count ? (abCount / (abCount + c1Count)) * 100 : 50}%` }}
                    title={`AB: ${abCount}`}
                  />
                  <div
                    className="bg-amber-500 h-full transition-all duration-300"
                    style={{ width: `${abCount + c1Count ? (c1Count / (abCount + c1Count)) * 100 : 50}%` }}
                    title={`C1: ${c1Count}`}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-on-surface-variant">
                  <span>{abCount} Katılımcı</span>
                  <span>{c1Count} Katılımcı</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. İnteraktif Karar Ağacı Tercih Dağılımları */}
          <div className="p-6 bg-surface rounded-xl border border-surface-border shadow-subtle space-y-5">
            <div>
              <h3 className="font-semibold text-sm text-on-surface">Video Aşamaları Karar Dağılımı</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">Katılımcıların her video karar noktasındaki tercih frekansları</p>
            </div>

            {stageAnalytics.length === 0 ? (
              <p className="text-xs text-on-surface-variant italic">Henüz karar verisi toplanmadı.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {stageAnalytics.map(st => {
                  const videosForGroup = getVideosForGroup(selectedCohort);
                  const label = getVideoLabel(st.stageNum, videosForGroup);
                  return (
                    <div key={st.stageNum} className="p-4 rounded-lg bg-surface-subtle/50 border border-surface-border space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-on-surface">
                          Aşama {st.stageNum}: {label}
                        </span>
                        <span className="text-[10px] font-mono text-on-surface-variant px-2 py-0.5 rounded bg-surface border border-surface-border">
                          {st.total} Seçim
                        </span>
                      </div>
                      <div className="space-y-2">
                        {st.items.map(item => (
                          <div key={item.name} className="space-y-1">
                            <div className="flex justify-between text-xs text-on-surface">
                              <span className="font-medium">{item.name}</span>
                              <span className="font-mono text-on-surface-variant">%{item.percent} ({item.count})</span>
                            </div>
                            <div className="h-2 w-full bg-surface rounded-full overflow-hidden border border-surface-border">
                              <div
                                className="h-full bg-brand rounded-full transition-all duration-300"
                                style={{ width: `${item.percent}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Likert ve Değerlendirme Anketi Skor Ortalamaları */}
          <div className="p-6 bg-surface rounded-xl border border-surface-border shadow-subtle space-y-5">
            <div>
              <h3 className="font-semibold text-sm text-on-surface">Likert ve Değerlendirme Puan Ortalamaları</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">Katılımcıların anket sorularına verdiği ortalama puanlar (1 - 5)</p>
            </div>

            {likertAnalytics.length === 0 ? (
              <p className="text-xs text-on-surface-variant italic">Likert değerlendirme sorusu bulunmuyor.</p>
            ) : (
              <div className="space-y-4">
                {likertAnalytics.map(q => (
                  <div key={q.id} className="p-4 rounded-lg bg-surface-subtle/40 border border-surface-border space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-on-surface">{q.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-brand bg-brand-subtle px-2.5 py-1 rounded">
                          Ortalama: {q.avg} / 5.0
                        </span>
                        <span className="text-[11px] font-mono text-on-surface-variant">
                          ({q.total} Yanıt)
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2 pt-1">
                      {[1, 2, 3, 4, 5].map(rating => {
                        const count = q.distribution[rating] || 0;
                        const pct = q.total > 0 ? Math.round((count / q.total) * 100) : 0;
                        return (
                          <div key={rating} className="text-center space-y-1">
                            <div className="text-[10px] font-mono text-on-surface-variant">{rating} Puan</div>
                            <div className="h-12 w-full bg-surface rounded border border-surface-border flex items-end p-0.5">
                              <div
                                className="w-full bg-brand/80 rounded-sm transition-all duration-300"
                                style={{ height: `${pct}%`, minHeight: count > 0 ? '4px' : '0px' }}
                              />
                            </div>
                            <div className="text-[10px] font-mono font-semibold text-on-surface">
                              %{pct} <span className="text-[9px] text-on-surface-variant font-normal">({count})</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* VIEW 2: INDIVIDUAL RESPONSES LIST ACCORDION */}
      {activeView === 'list' && (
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

                      {/* Action Toolbar with Inline Interactive Deletion */}
                      <div className="pt-3 border-t border-surface-border flex items-center justify-end">
                        {(() => {
                          const targetId = resp.userRef || resp.uid;
                          const currentStatus = deleteStatus[targetId];

                          if (currentStatus?.status === 'success') {
                            return (
                              <div className="px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-1.5 animate-fade-in">
                                <span className="material-symbols-rounded text-base">check_circle</span>
                                <span>Yanıt Silindi</span>
                              </div>
                            );
                          }

                          if (confirmingId === targetId) {
                            return (
                              <div className="flex flex-wrap items-center gap-2 animate-fade-in bg-surface p-1.5 rounded-lg border border-error/30 shadow-xs">
                                <span className="text-xs text-error font-medium pl-1">
                                  Bu yanıt silinsin mi?
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => executeDelete(targetId)}
                                    disabled={deletingId === targetId}
                                    className="px-3 py-1 rounded bg-error text-white text-xs font-semibold hover:bg-error/90 disabled:opacity-50 transition flex items-center gap-1.5 shadow-xs"
                                  >
                                    {deletingId === targetId ? (
                                      <>
                                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                        <span>Siliniyor...</span>
                                      </>
                                    ) : (
                                      <>
                                        <span className="material-symbols-rounded text-sm">delete</span>
                                        <span>Evet, Sil</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    onClick={() => setConfirmingId(null)}
                                    disabled={deletingId === targetId}
                                    className="px-2.5 py-1 rounded border border-surface-border text-xs text-on-surface-variant hover:bg-surface-subtle transition"
                                  >
                                    İptal
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div className="flex items-center gap-2">
                              {currentStatus?.status === 'error' && (
                                <span className="text-xs text-error font-mono">
                                  {currentStatus.message}
                                </span>
                              )}
                              <button
                                onClick={() => setConfirmingId(targetId)}
                                className="px-3 py-1.5 rounded text-xs font-medium text-error hover:bg-error/10 border border-error/30 transition flex items-center gap-1.5"
                              >
                                <span className="material-symbols-rounded text-base">delete</span>
                                <span>Yanıtı Sil</span>
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

    </div>
  );
};

export default SurveyResponsesPanel;
