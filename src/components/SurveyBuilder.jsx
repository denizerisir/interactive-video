import React from 'react';

const SurveyBuilder = ({ surveyDraft, setSurveyDraft, videoForm, setVideoForm, videoGroupTab, setVideoGroupTab, normalizeVideo, addVideo, removeVideo, moveVideo, editingVideoIndex, setEditingVideoIndex, questionForm, setQuestionForm, addQuestion, removeQuestion, moveQuestion, editingQuestionIndex, setEditingQuestionIndex, handleSaveDraft, handlePublish, surveyConfig, draggedVideoIndex, handleVideoDragStart, handleVideoDragOver, handleVideoDrop }) => {
  return (
    <div className="p-6 space-y-4 overflow-y-auto">
      <h2 className="text-2xl font-bold mb-6">Anket Hazırla</h2>

      {/* Builder Content */}
      <div className="border border-outline rounded-lg p-4 bg-surface-container-high/40 space-y-4">
        {/* Save & Publish */}
        <div className="flex gap-2">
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
                    <option value="radio">Çoktan Seçmeli (Radio)</option>
                    <option value="likert">Likert Ölçeği (1-5)</option>
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs text-on-surface-variant">Seçenekler (select/dropdown/radio için, virgülle)</label>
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
                      <span className="font-medium block">{`${idx + 1}. ${q.label || 'Soru'}`}</span>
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

            {/* Tetikleme Modu Ayarları */}
            {setSurveyDraft && (
              <div className="grid md:grid-cols-2 gap-3 bg-surface-container p-4 rounded border border-outline">
                <div className="space-y-1">
                  <label className="text-xs text-on-surface-variant">Karar Menüsü Tetikleme Modu</label>
                  <select
                    value={surveyDraft.triggerMode || 'test'}
                    onChange={(e) => setSurveyDraft(prev => ({ ...prev, triggerMode: e.target.value }))}
                    className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                  >
                    <option value="test">Test Modu (Belirli saniyede)</option>
                    <option value="progress">İlerleme Modu (%75)</option>
                    <option value="none">Video Sonu (%99)</option>
                  </select>
                </div>
                {(surveyDraft.triggerMode || 'test') === 'test' && (
                  <div className="space-y-1">
                    <label className="text-xs text-on-surface-variant">Tetikleme Süresi (saniye)</label>
                    <input
                      type="number"
                      min="1"
                      max="600"
                      value={surveyDraft.triggerTime ?? 5}
                      onChange={(e) => setSurveyDraft(prev => ({ ...prev, triggerTime: Math.max(1, parseInt(e.target.value, 10) || 5) }))}
                      className="w-full px-3 py-2 rounded border border-outline bg-surface-container-high"
                    />
                  </div>
                )}
              </div>
            )}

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
};

export default SurveyBuilder;
